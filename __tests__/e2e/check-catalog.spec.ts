import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs';
import { join } from 'path';

/**
 * E2E for the Check Catalog panel on the Settings tab.
 * - Renders all checks
 * - Search filters the list
 * - Severity + category filter combine correctly
 * - Toggling a check marks the form dirty + save writes disabledChecks to disk
 * - Reset button clears the file
 * - Heatmap (Governance tab) renders when violations exist
 */

const SETTINGS_PATH = join(process.cwd(), '.aidos', 'settings.json');
const VIOLATIONS_PATH = join(process.cwd(), '.aidos', 'last-violations.json');

const BASELINE_SETTINGS = {
  git: {
    autoCommitOnPass: true,
    autoPush: true,
    conventionalCommitsStrict: true,
    requireHooks: true,
  },
  hooks: { sessionStart: true, userPromptSubmit: true, postToolUse: true },
  gate: { mode: 'dev', maxRetries: 5, severityThreshold: 'major', disabledChecks: [] },
  router: { topK: 5, silentMode: false },
  memory: { autoSaveDecisions: false },
};

let origSettings: string | null = null;
let origViolations: string | null = null;

test.beforeAll(() => {
  origSettings = existsSync(SETTINGS_PATH) ? readFileSync(SETTINGS_PATH, 'utf-8') : null;
  origViolations = existsSync(VIOLATIONS_PATH) ? readFileSync(VIOLATIONS_PATH, 'utf-8') : null;
});

test.afterAll(() => {
  if (origSettings !== null) writeFileSync(SETTINGS_PATH, origSettings);
  else if (existsSync(SETTINGS_PATH)) unlinkSync(SETTINGS_PATH);
  if (origViolations !== null) writeFileSync(VIOLATIONS_PATH, origViolations);
  else if (existsSync(VIOLATIONS_PATH)) unlinkSync(VIOLATIONS_PATH);
});

test.beforeEach(() => {
  writeFileSync(SETTINGS_PATH, JSON.stringify(BASELINE_SETTINGS, null, 2) + '\n');
});

test.describe('Check catalog (Settings tab)', () => {
  test('renders catalog with search + severity filters', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/settings');

    const catalog = page.getByTestId('check-catalog');
    await expect(catalog).toBeVisible();

    // FILE_SIZE is in the catalog
    await expect(page.getByTestId('check-row-FILE_SIZE')).toBeVisible();
    // SECRET_COMMITTED is in the catalog
    await expect(page.getByTestId('check-row-SECRET_COMMITTED')).toBeVisible();

    // Search narrows
    await page.getByTestId('check-catalog-search').fill('secret');
    await expect(page.getByTestId('check-row-SECRET_COMMITTED')).toBeVisible();
    await expect(page.getByTestId('check-row-FILE_SIZE')).toHaveCount(0);

    // Clear + severity filter
    await page.getByTestId('check-catalog-search').fill('');
    await page.getByTestId('check-catalog-sev-minor').click();
    // FILE_SIZE is minor → should still be visible
    await expect(page.getByTestId('check-row-FILE_SIZE')).toBeVisible();
    // SECRET_COMMITTED is critical → should be hidden
    await expect(page.getByTestId('check-row-SECRET_COMMITTED')).toHaveCount(0);
  });

  test('toggling a check → save → disk has the disabled entry', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/settings');

    const toggle = page.getByTestId('check-toggle-TODO_COMMENT');
    await expect(toggle).toBeVisible();
    const before = await toggle.getAttribute('aria-checked');
    expect(before).toBe('true'); // not muted → switch "on"

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');

    // Save
    await page.getByTestId('settings-form-save').click();
    await expect(page.locator('text=/saved at/')).toBeVisible({ timeout: 5000 });

    const onDisk = JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8'));
    expect(onDisk.gate.disabledChecks).toContain('TODO_COMMENT');
  });

  test('mute all visible → bulk adds all filtered types to disabledChecks', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/settings');

    // Filter to only security/critical to keep the bulk small
    await page.getByTestId('check-catalog-sev-critical').click();
    await page.getByTestId('check-catalog-mute-all').click();

    // Save
    await page.getByTestId('settings-form-save').click();
    await expect(page.locator('text=/saved at/')).toBeVisible({ timeout: 5000 });

    const onDisk = JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8'));
    // Should have mostly critical-type mutes (at minimum FILE_SIZE is NOT in there)
    expect(onDisk.gate.disabledChecks.length).toBeGreaterThan(0);
    expect(onDisk.gate.disabledChecks).toContain('SECRET_COMMITTED');
    expect(onDisk.gate.disabledChecks).not.toContain('FILE_SIZE');
  });

  test('reset button removes settings.json → loader falls back to defaults', async ({
    page,
    context,
  }) => {
    // Pre-populate with some disabled checks so we can see it being cleared
    writeFileSync(
      SETTINGS_PATH,
      JSON.stringify(
        {
          ...BASELINE_SETTINGS,
          gate: { ...BASELINE_SETTINGS.gate, disabledChecks: ['FILE_SIZE', 'TODO_COMMENT'] },
        },
        null,
        2
      )
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);

    // Auto-confirm the native dialog
    page.on('dialog', (d) => d.accept());

    await page.goto('/aidos/settings');

    // Confirm the current state shows those as muted
    await expect(page.getByTestId('check-toggle-FILE_SIZE')).toHaveAttribute('aria-checked', 'false');

    await page.getByTestId('settings-reset-button').click();

    // After reload, toggle should be back to true
    await expect(page.getByTestId('check-toggle-FILE_SIZE')).toHaveAttribute('aria-checked', 'true', {
      timeout: 5000,
    });

    // And the file should be gone
    expect(existsSync(SETTINGS_PATH)).toBe(false);
  });
});

test.describe('Violation heatmap (Governance tab)', () => {
  test('renders per-file bars when violations exist', async ({ page, context }) => {
    writeFileSync(
      VIOLATIONS_PATH,
      JSON.stringify({
        capturedAt: new Date().toISOString(),
        mode: 'dev',
        result: 'FAIL',
        violations: [
          { type: 'SECRET_COMMITTED', file: 'src/config.ts', message: 'key leaked', line: 5 },
          { type: 'FILE_SIZE', file: 'src/huge.tsx', message: '500 lines', line: 1 },
          { type: 'FILE_SIZE', file: 'src/huge.tsx', message: '500 lines', line: 1 },
          { type: 'LAYER_VIOLATION', file: 'src/ui/Button.tsx', message: 'x', line: 3 },
          { type: 'TODO_COMMENT', file: 'src/ui/Button.tsx', message: 'y', line: 10 },
        ],
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');

    const heatmap = page.getByTestId('violation-heatmap');
    await expect(heatmap).toBeVisible();
    await expect(heatmap).toContainText('src/config.ts');
    await expect(heatmap).toContainText('src/huge.tsx');
    await expect(heatmap).toContainText('src/ui/Button.tsx');
  });

  test('hidden when no violations', async ({ page, context }) => {
    if (existsSync(VIOLATIONS_PATH)) unlinkSync(VIOLATIONS_PATH);
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');
    await expect(page.getByTestId('violation-heatmap')).toHaveCount(0);
  });
});
