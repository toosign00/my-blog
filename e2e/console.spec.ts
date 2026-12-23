import { encode } from 'next-auth/jwt';
import { expect, test } from './fixtures';

test('console requires a valid owner session and stays out of analytics', async ({
  page,
  next,
}) => {
  void next;
  const path = '/console/analytics';
  const res = await page.goto(path);
  expect(res?.headers()['cache-control']).toContain('no-store');
  await expect(page.getByRole('button', { name: 'GitHub로 콘솔 로그인' })).toBeVisible();
  await expect(page.locator('script[src*="insights"],script[src*="posthog"]')).toHaveCount(0);
  const name = 'authjs.session-token';
  for (const sub of ['999', '12345']) {
    const value = await encode({
      token: { sub },
      secret: 'e2e-only-local-test-session-secret',
      salt: name,
    });
    await page.context().addCookies([{ name, value, url: page.url() }]);
    await page.goto(path);
    if (sub === '999')
      await expect(page.getByRole('button', { name: 'GitHub로 콘솔 로그인' })).toBeVisible();
  }
  await expect(page.getByText('PostHog 연결 설정이 필요합니다.')).toBeVisible();
  await page.getByRole('link', { name: 'Search', exact: true }).click();
  await expect(page.getByText('Google Search Console 연결 설정이 필요합니다.')).toBeVisible();
});

test('PostHog records one sanitized view per navigation after consent', async ({ page, next }) => {
  void next;
  const events: string[] = [];
  await page.route('**/e/**', (route) => {
    events.push(route.request().postData() ?? '');
    return route.fulfill({ json: { status: 1 } });
  });
  await page.goto('/posts?private=sensitive-value');
  const consent = page.getByRole('button', { name: '동의', exact: true });
  await expect(consent).toBeVisible();
  expect(events).toHaveLength(0);
  await consent.click();
  await expect.poll(() => events.length).toBe(1);
  expect(events[0]).not.toContain('sensitive-value');
  expect(events[0]).toContain('pageview');
  await page
    .getByRole('link', { name: /^Read post:/ })
    .first()
    .click();
  await expect.poll(() => events.filter((e) => e.includes('pageview')).length).toBe(2);
  await page.getByRole('button', { name: '방문 분석 설정' }).click();
  await page.getByRole('button', { name: '동의 철회' }).click();
  await page.goto('/posts');
  await expect(page.getByRole('button', { name: '방문 분석 설정' })).toBeVisible();
  expect(events.filter((e) => e.includes('pageview'))).toHaveLength(2);
});
