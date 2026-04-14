import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, unlinkSync, mkdirSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

/**
 * E2E for the Settings export/import buttons.
 *
 * - Export triggers a download containing the current settings JSON
 * - Import reads a file, validates, PATCHes settings, reloads
 * - Invalid JSON shows an error banner
 */

const SETTINGS_PATH = join(process.cwd(), '.aidos', 'settings.json');

const BASELINE = {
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

test.beforeAll(() => {
  origSettings = existsSync(SETTINGS_PATH) ? readFileSync(SETTINGS_PATH, 'utf-8') : null;
});

test.afterAll(() => {
  if (origSettings !== null) writeFileSync(SETTINGS_PATH, origSettings);
  else if (existsSync(SETTINGS_PATH)) unlinkSync(SETTINGS_PATH);
});

test.beforeEach(() => {
  writeFileSync(SETTINGS_PATH, JSON.stringify(BASELINE, null, 2) + '\n');
});

test.describe('Settings export / import', () => {
  test('export button triggers a JSON download', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/settings');

    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('settings-export-button').click();
    const download = await downloadPromise;

    const suggestedName = download.suggestedFilename();
    expect(suggestedName).toMatch(/^aidos-settings-\d{4}-\d{2}-\d{2}\.json$/);

    // Save it to a temp dir and parse
    const tmpFile = join(tmpdir(), `aidos-export-test-${Date.now()}.json`);
    await download.saveAs(tmpFile);
    const content = JSON.parse(readFileSync(tmpFile, 'utf-8'));
    expect(content.git.autoCommitOnPass).toBe(true);
    expect(content.gate.disabledChecks).toEqual([]);
    unlinkSync(tmpFile);
  });

  test('import a valid settings file → PATCHes disk + reloads', async ({ page, context }) => {
    // Pre-create a valid modified settings file on disk for import
    const importTmp = join(
      tmpdir(),
      `aidos-import-test-${Date.now()}-${Math.random()}.json`
    );
    mkdirSync(tmpdir(), { recursive: true });
    const mutated = {
      ...BASELINE,
      git: { ...BASELINE.git, autoPush: false },
      gate: { ...BASELINE.gate, disabledChecks: ['FILE_SIZE', 'TODO_COMMENT'] },
    };
    writeFileSync(importTmp, JSON.stringify(mutated, null, 2));

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/settings');

    const fileInput = page.getByTestId('settings-import-file-input');
    await fileInput.setInputFiles(importTmp);

    // Success badge appears
    await expect(page.getByTestId('import-success')).toBeVisible({ timeout: 5_000 });

    // Page reloads shortly after success — wait for the toggle to reflect new state
    await expect(page.getByRole('switch', { name: 'autoPush' })).toHaveAttribute(
      'aria-checked',
      'false',
      { timeout: 5_000 }
    );

    // Disk matches
    const onDisk = JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8'));
    expect(onDisk.git.autoPush).toBe(false);
    expect(onDisk.gate.disabledChecks).toEqual(['FILE_SIZE', 'TODO_COMMENT']);

    unlinkSync(importTmp);
  });

  test('import an invalid JSON file → error banner', async ({ page, context }) => {
    const importTmp = join(
      tmpdir(),
      `aidos-import-bad-${Date.now()}-${Math.random()}.json`
    );
    writeFileSync(importTmp, '{ not: "valid" json');

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/settings');

    await page.getByTestId('settings-import-file-input').setInputFiles(importTmp);

    await expect(page.getByTestId('import-error')).toBeVisible({ timeout: 5_000 });
    await expect(page.getByTestId('import-error')).toContainText('invalid');

    unlinkSync(importTmp);
  });

  test('import valid-JSON-but-wrong-schema → error banner', async ({ page, context }) => {
    const importTmp = join(
      tmpdir(),
      `aidos-import-schema-${Date.now()}-${Math.random()}.json`
    );
    // Valid JSON, but missing required fields
    writeFileSync(importTmp, JSON.stringify({ git: { autoCommitOnPass: true } }));

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/settings');

    await page.getByTestId('settings-import-file-input').setInputFiles(importTmp);

    await expect(page.getByTestId('import-error')).toBeVisible({ timeout: 5_000 });

    unlinkSync(importTmp);
  });
});
