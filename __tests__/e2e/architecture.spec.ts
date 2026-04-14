import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs';
import { join } from 'path';

/**
 * E2E for the Architecture Diagram on the Overview tab.
 */
const MAP_PATH = join(process.cwd(), '.aidos', 'context-map.json');

let origMap: string | null = null;

test.beforeAll(() => {
  origMap = existsSync(MAP_PATH) ? readFileSync(MAP_PATH, 'utf-8') : null;
});

test.afterAll(() => {
  if (origMap !== null) writeFileSync(MAP_PATH, origMap);
  else if (existsSync(MAP_PATH)) unlinkSync(MAP_PATH);
});

test.beforeEach(() => {
  if (existsSync(MAP_PATH)) unlinkSync(MAP_PATH);
});

test.describe('Architecture diagram', () => {
  test('empty state: no context-map → shows onboarding', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');
    await expect(page.locator('text=no context-map.json found').first()).toBeVisible();
    await expect(page.locator('text=npm run context:map').first()).toBeVisible();
  });

  test('populated: layers render as bars with file counts', async ({ page, context }) => {
    writeFileSync(
      MAP_PATH,
      JSON.stringify({
        'src/components/Button.tsx': '[ui] (component) — exports: Button — 120 lines',
        'src/components/Form.tsx': '[ui] (component) — exports: Form — 80 lines',
        'src/components/Header.tsx': '[ui] (component) — exports: Header — 60 lines',
        'src/api/auth.ts': '[api] (api) — exports: login, logout — 200 lines',
        'src/api/users.ts': '[api] (api) — exports: getUser — 150 lines',
        'src/domain/User.ts': '[domain] (model) — exports: User — 50 lines',
        'src/infrastructure/db.ts': '[infrastructure] (config) — exports: db — 90 lines',
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');

    // Layer labels visible (using first() since the Overview page has multiple)
    await expect(page.locator('text=ui').first()).toBeVisible();
    await expect(page.locator('text=api').first()).toBeVisible();
    await expect(page.locator('text=domain').first()).toBeVisible();
    await expect(page.locator('text=infrastructure').first()).toBeVisible();

    // Per-layer counts
    await expect(page.locator('text=/3 files/').first()).toBeVisible(); // ui
    await expect(page.locator('text=/2 files/').first()).toBeVisible(); // api

    // Total mapped count
    await expect(page.locator('text=/total 7 files mapped/').first()).toBeVisible();
  });

  test('type badges render alongside layers', async ({ page, context }) => {
    writeFileSync(
      MAP_PATH,
      JSON.stringify({
        'src/a.tsx': '[ui] (component) — exports: A — 10 lines',
        'src/b.tsx': '[ui] (component) — exports: B — 10 lines',
        'src/api/c.ts': '[api] (api) — exports: C — 10 lines',
        'src/u.ts': '[utility] (utility) — exports: U — 10 lines',
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');

    await expect(page.locator('text=/component: 2/').first()).toBeVisible();
    await expect(page.locator('text=/api: 1/').first()).toBeVisible();
    await expect(page.locator('text=/utility: 1/').first()).toBeVisible();
  });

  test('Turkish locale: architecture empty state translates', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'tr', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');
    await expect(page.locator('text=/context-map\\.json bulunamadı/').first()).toBeVisible();
  });
});
