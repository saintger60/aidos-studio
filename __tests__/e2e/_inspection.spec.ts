import { test } from '@playwright/test';

/**
 * Internal inspection helper — visits every panel tab in both locales and
 * captures full-page screenshots. NOT run by default; trigger explicitly
 * via `npx playwright test _inspection.spec.ts`.
 */

const ROUTES = [
  { path: '/aidos', name: 'overview' },
  { path: '/aidos/roadmap', name: 'roadmap' },
  { path: '/aidos/governance', name: 'governance' },
  { path: '/aidos/protocols', name: 'protocols' },
  { path: '/aidos/health', name: 'health' },
  { path: '/aidos/settings', name: 'settings' },
];

for (const locale of ['tr', 'en'] as const) {
  for (const r of ROUTES) {
    test(`screenshot ${locale} ${r.name}`, async ({ page, context }) => {
      await context.addCookies([
        { name: 'aidos-locale', value: locale, domain: 'localhost', path: '/' },
      ]);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(r.path);
      await page.waitForLoadState('networkidle');
      await page.screenshot({
        path: `test-results/inspection/${locale}-${r.name}.png`,
        fullPage: true,
      });
    });
  }
}
