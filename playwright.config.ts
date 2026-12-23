import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    {
      name: 'webkit',
      testMatch: [
        '**/projects.spec.ts',
        '**/accessibility.spec.ts',
        '**/compatibility.spec.ts',
        '**/recovery.spec.ts',
        '**/images.spec.ts',
      ],
      use: { browserName: 'webkit' },
    },
  ],
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: 'http://127.0.0.1:3100',
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node scripts/sync-covers.mjs && pnpm exec next dev --hostname 127.0.0.1 --port 3100',
    url: 'http://127.0.0.1:3100/indexnow-key.txt',
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      E2E_TEST: '1',
      NEXT_PUBLIC_ANALYTICS_TEST: '1',
      NEXT_PUBLIC_POSTHOG_KEY: 'phc_local_test',
      AUTH_SECRET: 'e2e-only-local-test-session-secret',
      AUTH_GITHUB_ID: 'e2e',
      AUTH_GITHUB_SECRET: 'e2e',
      CONSOLE_GITHUB_ID: '12345',
      POSTHOG_ENDPOINT_KEY: '',
      GSC_REFRESH_TOKEN: '',
      NEXT_TELEMETRY_DISABLED: '1',
      CLOUDFLARE_ACCOUNT_ID: 'e2e-account',
      CLOUDFLARE_D1_DATABASE_ID: 'e2e-database',
      CLOUDFLARE_API_TOKEN: 'e2e-token',
      CLOUDFLARE_IMAGE_PLACEHOLDERS_KV_NAMESPACE_ID: 'e2e-images',
      INDEXNOW_KEY: 'e2e-indexnow-key',
    },
  },
});
