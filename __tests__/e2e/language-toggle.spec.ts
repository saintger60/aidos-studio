import { test, expect } from '@playwright/test';

/**
 * E2E test for the AIDOS panel language toggle.
 *
 * Exercises the REAL click → cookie → reload → new render flow in a real
 * Chromium instance. Labels render as "[ overview ]" with literal brackets,
 * so locators use substring matching rather than ^$ anchors.
 */

test.describe('Language toggle', () => {
  test('TR → EN: clicking the pill switches all labels', async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/aidos');

    // Baseline: Turkish labels
    await expect(page.getByRole('link', { name: /özet/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /yol haritası/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /sistem sağlığı/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /ayarlar/ })).toBeVisible();

    // Click the language toggle (accessible by aria-label "Switch to English")
    const toggle = page.getByRole('button', { name: /switch to english/i });
    await expect(toggle).toBeVisible();
    await toggle.click();

    // After reload — English tabs should appear and Turkish should be gone
    await expect(page.getByRole('link', { name: /\[ overview \]/ })).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('link', { name: /\[ roadmap \]/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /\[ health \]/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /\[ settings \]/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /özet/ })).toHaveCount(0);

    // Cookie must be set
    const cookies = await context.cookies();
    const aidosCookie = cookies.find((c) => c.name === 'aidos-locale');
    expect(aidosCookie?.value).toBe('en');
  });

  test('EN → TR: round-trip also works', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');

    // Confirm starting state is EN
    await expect(page.getByRole('link', { name: /\[ overview \]/ })).toBeVisible();

    const toggle = page.getByRole('button', { name: /switch to türkçe/i });
    await toggle.click();

    // Turkish labels should appear
    await expect(page.getByRole('link', { name: /özet/ })).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('link', { name: /yol haritası/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /\[ overview \]/ })).toHaveCount(0);

    const cookies = await context.cookies();
    const aidosCookie = cookies.find((c) => c.name === 'aidos-locale');
    expect(aidosCookie?.value).toBe('tr');
  });

  test('About AIDOS section translates via cookie', async ({ page, context }) => {
    // Turkish
    await context.addCookies([
      { name: 'aidos-locale', value: 'tr', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');
    await expect(page.locator('text=Deterministik Yönetişim').first()).toBeVisible();

    // English
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');
    await expect(page.locator('text=Deterministic Governance').first()).toBeVisible();
    await expect(page.locator('text=Deterministik Yönetişim').first()).toHaveCount(0);
  });

  test('ProjectHero labels translate (framework / language etc)', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'tr', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');
    // Turkish: "çatı"
    await expect(page.locator('text=çatı').first()).toBeVisible();

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');
    // English: "framework"
    await expect(page.locator('text=framework').first()).toBeVisible();
  });
});
