import { defineConfig, devices } from '@playwright/test';
import { baseURL, ensureSiteDir, port, siteDir } from './tests/e2e/site';

// The server may start before global setup has built the fixture, so the directory must exist.
ensureSiteDir();

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '*.spec.ts',
  globalSetup: './tests/e2e/global-setup.ts',
  fullyParallel: true,
  workers: 4,
  retries: 0,
  reporter: [['list']],
  use: { baseURL, ...devices['Desktop Chrome'] },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: {
    // --dev reads files per request, so the build that global setup runs is picked up.
    command: `pnpm exec sirv "${siteDir}" --dev --host 127.0.0.1 --port ${port}`,
    port,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
