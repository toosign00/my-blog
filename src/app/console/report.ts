export type Table = { title: string; columns: string[]; rows: (string | number)[][] };
export type View = {
  day: string;
  visitor: string;
  session_id: string;
  path: string;
  kind: string;
  source: string;
  medium: string;
  campaign: string;
  country: string;
  device: string;
  seconds: number;
  depth: number;
  actions: string[];
};

function counts(title: string, values: string[], metric: string): Table {
  const groups = new Map<string, number>();
  for (const value of values) groups.set(value, (groups.get(value) ?? 0) + 1);
  return { title, columns: ['항목', metric], rows: [...groups].sort((a, b) => b[1] - a[1]) };
}
export function dates(days: number, zone: string) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: zone }).format(new Date());
  return Array.from({ length: days }, (_, i) =>
    new Date(Date.parse(today) - (days - i - 1) * 86400000).toISOString().slice(0, 10)
  );
}
function metrics(views: View[]) {
  const sessions = new Set(views.map((v) => v.session_id)).size;
  return [
    new Set(views.map((v) => v.visitor)).size,
    sessions,
    views.length,
    Math.round(views.reduce((s, v) => s + Number(v.seconds), 0) / (sessions || 1)),
  ];
}
export function summarize(all: View[], days: number, tab: string): Table[] {
  const range = dates(days * 2, 'Asia/Seoul');
  const current = range.slice(days);
  const views = all.filter((v) => current.includes(v.day));
  if (!views.length) return [];
  const sessions = Object.values(Object.groupBy(views, (v) => v.session_id)).filter(
    (s): s is View[] => !!s
  );
  const entries = sessions.map((s) => s[0]);
  if (tab === 'Traffic')
    return [
      counts(
        '유입 출처',
        entries.map((v) => v.source || 'direct'),
        '세션'
      ),
      counts(
        '캠페인 · 매체',
        entries
          .filter((v) => v.medium || v.campaign)
          .map((v) => [v.campaign, v.medium].filter(Boolean).join(' / ')),
        '세션'
      ),
      counts(
        '국가',
        entries.map((v) => v.country || '미상'),
        '세션'
      ),
      counts(
        '기기',
        entries.map((v) => v.device || '미상'),
        '세션'
      ),
    ];
  if (tab === 'Journey')
    return [
      counts(
        '첫 페이지',
        entries.map((v) => v.path),
        '세션'
      ),
      counts(
        '페이지 이동',
        sessions.flatMap((s) => s.slice(1).map((v, i) => `${s[i].path} → ${v.path}`)),
        '이동'
      ),
      counts(
        '마지막 관측 페이지',
        sessions.map((s) => s[s.length - 1].path),
        '세션'
      ),
    ];
  if (tab === 'Events')
    return [
      counts(
        '이벤트',
        views.flatMap((v) => v.actions),
        '횟수'
      ),
      counts(
        '페이지별 행동',
        views.flatMap((v) => v.actions.map((a) => `${v.path} · ${a}`)),
        '횟수'
      ),
    ];
  const posts = Object.entries(
    Object.groupBy(
      views.filter((v) => v.kind === 'post'),
      (v) => v.path
    )
  )
    .map(([path, list]) => {
      const group = list ?? [];
      return [
        path,
        group.length,
        Math.round(group.reduce((sum, v) => sum + Number(v.seconds), 0) / group.length),
        ...[25, 50, 75, 100].map(
          (d) =>
            Math.round((100 * group.filter((v) => Number(v.depth) >= d).length) / group.length) +
            '%'
        ),
      ];
    })
    .sort((a, b) => Number(b[1]) - Number(a[1]));
  if (tab === 'Content')
    return [
      {
        title: '게시물별 본문 도달률',
        columns: ['경로', '조회', '평균 활성(초)', '25%', '50%', '75%', '100%'],
        rows: posts,
      },
    ];
  const now = metrics(views);
  const before = metrics(all.filter((v) => range.slice(0, days).includes(v.day)));
  return [
    {
      title: '방문 요약',
      columns: ['지표', `최근 ${days}일`, `직전 ${days}일`, '증감률'],
      rows: ['브라우저 방문자', '세션', '페이지뷰', '세션당 활성 시간(초)'].map((label, i) => [
        label,
        now[i],
        before[i],
        before[i] ? `${(((now[i] - before[i]) / before[i]) * 100).toFixed(1)}%` : '—',
      ]),
    },
    {
      title: '인기 글',
      columns: ['경로', '조회'],
      rows: posts.slice(0, 5).map((row) => row.slice(0, 2)),
    },
    counts(
      '유입 출처',
      entries.map((v) => v.source || 'direct'),
      '세션'
    ),
    {
      title: '일별 추이',
      columns: ['날짜', '방문자', '세션', '조회'],
      rows: current
        .reverse()
        .map((date) => [date, ...metrics(views.filter((v) => v.day === date)).slice(0, 3)]),
    },
  ];
}
