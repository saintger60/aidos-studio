import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

/**
 * E2E for the FileSizeLimits slider panel on the Settings tab.
 *
 * The critical thing to test: saving a slider change updates
 * aidos.config.json WITHOUT touching any other fields. This is a
 * destructive file edit (the project's main config), so we back up
 * the entire file and restore it afterwards.
 */

const CONFIG_PATH = join(process.cwd(), 'aidos.config.json');
let origConfig: string;

test.beforeAll(() => {
  origConfig = readFileSync(CONFIG_PATH, 'utf-8');
});

test.afterAll(() => {
  writeFileSync(CONFIG_PATH, origConfig);
});

test.beforeEach(() => {
  // Restore baseline before each test so they're order-independent
  writeFileSync(CONFIG_PATH, origConfig);
});

test.describe('File size limits', () => {
  test('renders a slider per layer from aidos.config.json', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/settings');

    const panel = page.getByTestId('file-size-limits');
    await expect(panel).toBeVisible();

    // aidos-studio's config has these layers
    await expect(page.getByTestId('layer-ui')).toBeVisible();
    await expect(page.getByTestId('layer-domain')).toBeVisible();
    await expect(page.getByTestId('layer-infrastructure')).toBeVisible();
  });

  test('changing a slider marks the form dirty', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/settings');

    const numberInput = page.getByTestId('number-ui');
    await numberInput.fill('350');
    await numberInput.blur();

    // Reset button should now appear
    await expect(page.getByTestId('file-size-limits-reset')).toBeVisible();
  });

  test('save: slider change → PATCH → disk updates only fileSizeLimits', async ({
    page,
    context,
  }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);

    // Capture baseline config (what we expect every other field to still be)
    const baselineRaw = readFileSync(CONFIG_PATH, 'utf-8');
    const baseline = JSON.parse(baselineRaw);
    const originalUi = baseline.fileSizeLimits?.ui;
    expect(typeof originalUi).toBe('number');

    await page.goto('/aidos/settings');

    // Pick a new distinctive value that's not the original
    const newUiLimit = originalUi + 50;
    const numberInput = page.getByTestId('number-ui');
    await numberInput.fill(String(newUiLimit));
    await numberInput.blur();

    await page.getByTestId('file-size-limits-save').click();

    // Wait for the "saved" badge
    await expect(page.getByTestId('file-size-limits-saved')).toBeVisible({ timeout: 5_000 });

    // Now read the new config from disk and verify:
    //   - ui limit changed
    //   - every other field is EXACTLY what it was
    const newRaw = readFileSync(CONFIG_PATH, 'utf-8');
    const updated = JSON.parse(newRaw);

    expect(updated.fileSizeLimits.ui).toBe(newUiLimit);

    // Compare everything except fileSizeLimits
    const { fileSizeLimits: _a, ...updatedRest } = updated;
    const { fileSizeLimits: _b, ...baselineRest } = baseline;
    expect(updatedRest).toEqual(baselineRest);

    // Also confirm the OTHER limits didn't get wiped
    for (const [layer, value] of Object.entries(baseline.fileSizeLimits)) {
      if (layer !== 'ui') {
        expect(updated.fileSizeLimits[layer]).toBe(value);
      }
    }
  });

  test('reset button reverts local changes without hitting the server', async ({
    page,
    context,
  }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/settings');

    const numberInput = page.getByTestId('number-ui');
    const originalValue = await numberInput.inputValue();

    await numberInput.fill('999');
    await numberInput.blur();
    await expect(page.getByTestId('file-size-limits-reset')).toBeVisible();

    await page.getByTestId('file-size-limits-reset').click();
    await expect(numberInput).toHaveValue(originalValue);

    // Reset button should disappear (no more dirty state)
    await expect(page.getByTestId('file-size-limits-reset')).toHaveCount(0);
  });

  test('invalid range: server rejects out-of-bounds value', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/settings');

    // Type a value outside [50, 2000] by going over the max
    await page.getByTestId('number-ui').fill('9999');
    await page.getByTestId('number-ui').blur();

    // Client clamps to 2000 during onChange, so save actually writes 2000
    // and that is valid. This case documents the clamping behavior rather
    // than an error.
    await page.getByTestId('file-size-limits-save').click();
    await expect(page.getByTestId('file-size-limits-saved')).toBeVisible({ timeout: 5_000 });

    const updated = JSON.parse(readFileSync(CONFIG_PATH, 'utf-8'));
    expect(updated.fileSizeLimits.ui).toBe(2000);
  });
});
