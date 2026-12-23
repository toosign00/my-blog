import { dates, summarize, type Table, type View } from './report';

async function request(url: string, body: URLSearchParams | string, token?: string) {
  const response = await fetch(url, {
    method: 'POST',
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
    body,
    headers: token
      ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      : undefined,
  });
  if (!response.ok) throw Error('Report unavailable');
  return response.json();
}

export async function behavior(days: number, tab: string) {
  const { POSTHOG_PROJECT_ID: id, POSTHOG_ENDPOINT_KEY: key } = process.env;
  if (!id || !key) return null;
  const views: View[] = [];
  for (let offset = 0; offset < 50000; offset += 1000) {
    const { results, columns } = await request(
      `https://us.posthog.com/api/projects/${encodeURIComponent(id)}/endpoints/blog_views/run`,
      JSON.stringify({ limit: 1000, offset }),
      key
    );
    if (!Array.isArray(results)) throw Error('Invalid data');
    for (const row of results) {
      const view = Array.isArray(row)
        ? Object.fromEntries(columns.map((name: string, i: number) => [name, row[i]]))
        : row;
      if (
        !view.session_id ||
        !view.visitor ||
        !view.day ||
        !view.path ||
        !Array.isArray(view.actions)
      )
        throw Error('Invalid view');
      views.push(view);
    }
    if (results.length < 1000) return summarize(views, days, tab);
  }
  throw Error('Report too large');
}

export async function search(days: number): Promise<Table[] | null> {
  const {
    GSC_REFRESH_TOKEN: refresh_token,
    GSC_CLIENT_ID: client_id,
    GSC_CLIENT_SECRET: client_secret,
  } = process.env;
  if (!refresh_token || !client_id || !client_secret) return null;
  const token = await request(
    'https://oauth2.googleapis.com/token',
    new URLSearchParams({ refresh_token, client_id, client_secret, grant_type: 'refresh_token' })
  );
  if (!token.access_token) throw Error('Google authentication failed');
  const range = dates(days, 'America/Los_Angeles');
  return Promise.all(
    [['page'], ['query', 'page']].map(async (dimensions) => {
      const paired = dimensions.length === 2;
      const data = await request(
        'https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Atoosign.me/searchAnalytics/query',
        JSON.stringify({
          startDate: range[0],
          endDate: range[days - 1],
          dimensions,
          dataState: 'final',
          rowLimit: 100,
        }),
        token.access_token
      );
      return {
        title: paired ? '검색어별 유입 글 · 상위 100' : '검색 페이지 · 상위 100',
        columns: [...(paired ? ['검색어'] : []), '페이지', '클릭', '노출', 'CTR', '순위'],
        rows: (data.rows ?? []).map(
          (row: {
            keys: string[];
            clicks: number;
            impressions: number;
            ctr: number;
            position: number;
          }) => [
            ...row.keys,
            row.clicks,
            row.impressions,
            `${(row.ctr * 100).toFixed(1)}%`,
            row.position.toFixed(1),
          ]
        ),
      };
    })
  );
}
