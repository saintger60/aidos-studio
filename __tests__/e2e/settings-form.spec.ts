import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, rmSync } from 'fs';
import { join } from 'path';

const SETTINGS_PATH = join(process.cwd(), '.aidos', 'settings.json');

/**
 * E2E tests for the AIDOS settings form.
 *
 * Verifies the full round-trip: user clicks a toggle → API PATCH →
 * `.aidos/settings.json` on disk reflects the new value → reload
 * still shows the new value.
 *
 * These tests write to the REAL settings file for the devos-studio
 * project. beforeEach resets to a known baseline so tests can run
 * in any order. afterAll restores the original file.
 */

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

let originalContent: string | null = null;

test.beforeAll(() => {
  if (existsSync(SETTINGS_PATH)) {
    originalContent = readFileSync(SETTINGS_PATH, 'utf-8');
  }
});

test.beforeEach(() => {
  writeFileSync(SETTINGS_PATH, JSON.stringify(BASELINE, null, 2) + '\n');
});

test.afterAll(() => {
  if (originalContent !== null) {
    writeFileSync(SETTINGS_PATH, originalContent);
  } else if (existsSync(SETTINGS_PATH)) {
    rmSync(SETTINGS_PATH);
  }
});

test.describe('Settings form', () => {
  // All settings-form assertions look for English strings (saved at, discard,
  // etc), so every test sets the EN cookie before navigation.
  test.beforeEach(async ({ context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
  });

  test('clicking a toggle updates state → save writes to .aidos/settings.json', async ({ page }) => {
    await page.goto('/aidos/settings');

    // Find the autoCommitOnPass toggle — it has role="switch" and aria-label
    const toggle = page.getByRole('switch', { name: 'autoCommitOnPass' });
    await expect(toggle).toBeVisible();

    // Read initial state
    const initialChecked = await toggle.getAttribute('aria-checked');
    expect(initialChecked).toBe('true');

    // Click to flip it off
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');

    // Save button should become enabled
    const saveButton = page.getByTestId('settings-form-save');
    await expect(saveButton).toBeEnabled();
    await saveButton.click();

    // Wait for PATCH to complete — save bar status changes
    await expect(page.locator('text=/saved at/')).toBeVisible({ timeout: 5000 });

    // Verify disk state
    const onDisk = JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8'));
    expect(onDisk.git.autoCommitOnPass).toBe(false);
  });

  test('reload preserves saved state', async ({ page }) => {
    // Save a change, reload, confirm it stuck
    await page.goto('/aidos/settings');
    const toggle = page.getByRole('switch', { name: 'autoPush' });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await page.getByTestId('settings-form-save').click();
    await expect(page.locator('text=/saved at/')).toBeVisible({ timeout: 5000 });

    // Fresh page load
    await page.goto('/aidos/settings');
    const reloadedToggle = page.getByRole('switch', { name: 'autoPush' });
    await expect(reloadedToggle).toHaveAttribute('aria-checked', 'false');

    const onDisk = JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8'));
    expect(onDisk.git.autoPush).toBe(false);
  });

  test('discard button reverts unsaved changes', async ({ page }) => {
    await page.goto('/aidos/settings');
    const toggle = page.getByRole('switch', { name: 'autoPush' });
    const initial = await toggle.getAttribute('aria-checked');

    await toggle.click();
    const flipped = initial === 'true' ? 'false' : 'true';
    await expect(toggle).toHaveAttribute('aria-checked', flipped);

    const discard = page.getByRole('button', { name: /\[ discard \]/ });
    await discard.click();

    await expect(toggle).toHaveAttribute('aria-checked', initial!);
  });

  test('gate mode select actually switches', async ({ page }) => {
    await page.goto('/aidos/settings');

    const fullPill = page.getByRole('button', { name: /^full$/ }).first();
    await fullPill.click();

    const saveButton = page.getByTestId('settings-form-save');
    await saveButton.click();
    await expect(page.locator('text=/saved at/')).toBeVisible({ timeout: 5000 });

    const onDisk = JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8'));
    expect(onDisk.gate.mode).toBe('full');
  });
});
