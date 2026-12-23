import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { auth, isOwner, signIn, signOut } from '@/auth';
import { Button, buttonClass } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { getSiteVisits } from '@/utils/views-util';
import { behavior, search } from '../data';

const tabs = ['Overview', 'Traffic', 'Content', 'Journey', 'Events', 'Search'];
export async function Dashboard({
  home = false,
  days,
  tab,
}: {
  home?: boolean;
  days: number;
  tab: string;
}) {
  await connection();
  const missing = [
    'AUTH_SECRET',
    'AUTH_GITHUB_ID',
    'AUTH_GITHUB_SECRET',
    'CONSOLE_GITHUB_ID',
  ].filter((name) => !process.env[name]);
  if (missing.length) {
    if (process.env.NODE_ENV !== 'development') notFound();
    return (
      <Card padding='lg' className='column gap-3'>
        <h1 className='section-heading'>콘솔 로그인 설정이 필요합니다</h1>
        <p>
          <code>.env.local</code>에 다음 항목을 추가하고 개발 서버를 다시 시작해 주세요.
        </p>
        <ul>
          {missing.map((name) => (
            <li key={name}>
              <code>{name}</code>
            </li>
          ))}
        </ul>
        <p className='text-secondary'>
          설정 방법은 docs/analytics/README.md에서 확인할 수 있습니다.
        </p>
      </Card>
    );
  }
  if (!tabs.includes(tab)) notFound();
  const session = await auth();
  if (!session)
    return (
      <form
        action={async () => {
          'use server';
          await signIn('github', { redirectTo: home ? '/console' : '/console/analytics' });
        }}
      >
        <Button type='submit'>GitHub로 콘솔 로그인</Button>
      </form>
    );
  if (!isOwner(session.user?.id)) notFound();
  return (
    <div className='column gap-6'>
      <header className='flex items-center justify-between'>
        <h1 className='section-heading'>Console</h1>
        <form
          action={async () => {
            'use server';
            await signOut({ redirectTo: '/' });
          }}
        >
          <Button type='submit' size='sm'>
            로그아웃
          </Button>
        </form>
      </header>
      <div className='flex flex-col gap-6 tablet:flex-row'>
        <nav className='flex flex-wrap gap-3 tablet:flex-col'>
          {['Console 홈', ...tabs].map((name, i) => (
            <Link
              prefetch={false}
              key={name}
              href={
                i === 0 ? '/console' : `/console/analytics?tab=${name}&days=${home ? 30 : days}`
              }
              aria-current={(home ? i === 0 : name === tab) ? 'page' : undefined}
              className='focus-ring text-secondary aria-[current=page]:font-semibold aria-[current=page]:text-primary'
            >
              {name}
            </Link>
          ))}
        </nav>
        <section className='column min-w-0 flex-1 gap-4'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <h2 className='section-heading'>{home ? '최근 7일' : tab}</h2>
            {home ? (
              <Link
                prefetch={false}
                href='/console/analytics'
                className={buttonClass({ size: 'sm' })}
              >
                상세 분석
              </Link>
            ) : (
              <div className='flex gap-2'>
                {[7, 30, 90].map((n) => (
                  <Link
                    prefetch={false}
                    key={n}
                    aria-current={n === days ? 'true' : undefined}
                    className={buttonClass({ size: 'sm', className: 'aria-current:bg-fill-weak' })}
                    href={`?tab=${tab}&days=${n}`}
                  >
                    {n}일
                  </Link>
                ))}
              </div>
            )}
          </div>
          <p className='text-caption text-secondary'>
            {tab === 'Search'
              ? 'Google 검색 · 미국 태평양 시간 · 확정 데이터만 표시하며 일부 검색어는 생략됩니다.'
              : 'PostHog · 한국 시간 · 동의한 방문자 기준, 오늘 포함'}
          </p>
          {home && <SiteVisits />}
          <Report tab={tab} days={days} />
        </section>
      </div>
    </div>
  );
}
async function Report({ days, tab }: { days: number; tab: string }) {
  const tables = await (tab === 'Search' ? search(days) : behavior(days, tab)).catch(
    () => false as const
  );
  if (tables === false)
    return <p role='alert'>통계를 불러오지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.</p>;
  if (!tables)
    return <p>{tab === 'Search' ? 'Google Search Console' : 'PostHog'} 연결 설정이 필요합니다.</p>;
  if (!tables.length) return <p>선택한 기간에 수집된 데이터가 없습니다.</p>;
  return tables.map((table) => (
    <Card key={table.title} padding='md' className='min-w-0 overflow-x-auto'>
      <h3 className='mb-4 font-semibold'>{table.title}</h3>
      {table.rows.length ? (
        <table aria-label={table.title} className='w-full text-left text-caption'>
          <thead>
            <tr>
              {table.columns.map((col) => (
                <th key={col} className='whitespace-nowrap p-2 text-secondary'>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={JSON.stringify(row)} className='border-default border-t'>
                {table.columns.map((col, i) => (
                  <td key={col} className='p-2 tabular-nums'>
                    {row[i]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>데이터가 없습니다.</p>
      )}
    </Card>
  ));
}

async function SiteVisits() {
  const visits = await getSiteVisits().catch(() => null);
  return (
    <Card padding='md'>
      <h3 className='font-semibold'>D1 방문 집계</h3>
      <p className='text-secondary'>
        {visits
          ? `오늘 ${Number(visits.today).toLocaleString('ko-KR')}회 · 누적 ${Number(visits.total).toLocaleString('ko-KR')}회`
          : '집계를 불러오지 못했습니다.'}
      </p>
    </Card>
  );
}
