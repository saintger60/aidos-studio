import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright config for AIDOS Studio E2E tests.
 *
 * Dev server is assumed to already be running on :4747. We don't spawn
 * it here because the user usually has it up via `npm run dev`.
 */
export default defineConfig({
  testDir: './__tests__/e2e',
  fullyParallel: true,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4747',
    trace: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
