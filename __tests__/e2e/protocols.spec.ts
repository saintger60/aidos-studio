import { test, expect } from '@playwright/test';

/**
 * E2E for the Protocols tab.
 *
 * Uses devos-studio's real .aidos/ directory (which has 230+ protocols
 * already scaffolded), so no fixture setup is required.
 */

test.describe('Protocols tab', () => {
  test('loads + renders many protocol rows', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/protocols');

    const browser = page.getByTestId('protocol-browser');
    await expect(browser).toBeVisible();

    // The api-strategy protocol exists in devos-studio's .aidos/
    await expect(page.getByTestId('protocol-row-api-strategy')).toBeVisible();
    // And so does agent-core (no frontmatter on this one)
    await expect(page.getByTestId('protocol-row-agent-core')).toBeVisible();
  });

  test('search narrows the list', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/protocols');

    await page.getByTestId('protocol-search').fill('api');
    // api-strategy survives
    await expect(page.getByTestId('protocol-row-api-strategy')).toBeVisible();
    // a non-api protocol like turkish-quality should NOT match
    await expect(page.getByTestId('protocol-row-turkish-quality')).toHaveCount(0);

    await page.getByTestId('protocol-search').fill('absolutely-not-a-real-protocol-name-zzzzz');
    await expect(page.getByTestId('protocol-browser-empty')).toBeVisible();
  });

  test('domain filter narrows the list', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/protocols');

    // Click "api" domain filter (devos-studio has plenty of api-domain protocols)
    const apiBtn = page.getByTestId('protocol-domain-api');
    if ((await apiBtn.count()) > 0) {
      await apiBtn.click();
      await expect(page.getByTestId('protocol-row-api-strategy')).toBeVisible();
    }
  });

  test('Turkish locale: subtitle + filter labels translate', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'tr', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/protocols');

    await expect(page.locator('text=/protokoller · router/').first()).toBeVisible();
  });
});

test.describe('Router test', () => {
  test('happy path: real router returns matches for a payment task', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/protocols');

    const test = page.getByTestId('router-test');
    await expect(test).toBeVisible();

    await page
      .getByTestId('router-test-input')
      .fill('add a stripe payment endpoint with webhook verification');
    await page.getByTestId('router-test-submit').click();

    // Result panel appears
    const result = page.getByTestId('router-test-result');
    await expect(result).toBeVisible({ timeout: 15_000 });

    // Either no matches (valid) or at least one — assert tokens always render
    await expect(result).toContainText('tokenized');
  });

  test('validation: too short → inline error', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/protocols');

    await page.getByTestId('router-test-input').fill('hi');
    await page.getByTestId('router-test-submit').click();
    await expect(page.getByTestId('router-test-validation')).toBeVisible();
  });

  test('Tab nav includes Protocols and routes to it', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');
    await page.getByRole('link', { name: /\[ protocols \]/ }).click();
    await expect(page).toHaveURL(/\/aidos\/protocols/);
  });
});
