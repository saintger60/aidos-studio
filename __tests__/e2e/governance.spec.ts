import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs';
import { join } from 'path';

/**
 * E2E tests for the Governance panel tab.
 *
 * Coverage:
 *   1. Empty state — no gate-history.json, onboarding message visible
 *   2. Populated state — seeded gate-history shows stats + chart
 *   3. ViolationList — seeded last-violations.json renders rows + severity badges
 *   4. Run-gate action — real click → spawn validate.ts → disk file updated
 *   5. Run-doctor action — real click → response rendered inline
 *
 * We write to the real .aidos/ directory and clean up afterwards.
 */

const HISTORY_PATH = join(process.cwd(), '.aidos', 'gate-history.json');
const VIOLATIONS_PATH = join(process.cwd(), '.aidos', 'last-violations.json');

function backup(path: string): string | null {
  return existsSync(path) ? readFileSync(path, 'utf-8') : null;
}

function restore(path: string, original: string | null) {
  if (original !== null) {
    writeFileSync(path, original);
  } else if (existsSync(path)) {
    unlinkSync(path);
  }
}

let origHistory: string | null = null;
let origViolations: string | null = null;

test.beforeAll(() => {
  origHistory = backup(HISTORY_PATH);
  origViolations = backup(VIOLATIONS_PATH);
});

test.afterAll(() => {
  restore(HISTORY_PATH, origHistory);
  restore(VIOLATIONS_PATH, origViolations);
});

test.beforeEach(() => {
  // Ensure a clean slate per test
  if (existsSync(HISTORY_PATH)) unlinkSync(HISTORY_PATH);
  if (existsSync(VIOLATIONS_PATH)) unlinkSync(VIOLATIONS_PATH);
});

test.describe('Governance tab', () => {
  test('empty state: no gate-history yet → shows onboarding', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');

    await expect(page.locator('text=no gate runs yet').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /\[ run gate \]/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /\[ doctor \]/ })).toBeVisible();
  });

  test('populated state: seeded gate-history shows stats + chart', async ({ page, context }) => {
    writeFileSync(
      HISTORY_PATH,
      JSON.stringify({
        runs: [
          {
            result: 'PASS',
            durationMs: 5000,
            steps: [{ name: 'lint', result: 'PASS', durationMs: 500 }],
            timestamp: '2026-04-14T10:00:00Z',
            mode: 'fast',
          },
          {
            result: 'FAIL',
            durationMs: 7000,
            steps: [{ name: 'lint', result: 'FAIL', durationMs: 600 }],
            timestamp: '2026-04-14T11:00:00Z',
            mode: 'dev',
          },
          {
            result: 'PASS',
            durationMs: 6000,
            steps: [{ name: 'lint', result: 'PASS', durationMs: 550 }],
            timestamp: '2026-04-14T12:00:00Z',
            mode: 'full',
          },
        ],
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');

    // Pass rate = 2/3 = 67%
    await expect(page.locator('text=/67%/').first()).toBeVisible();
    // Last run is PASS
    await expect(page.locator('text=/\\bPASS\\b/').first()).toBeVisible();
    // SVG chart rendered
    await expect(page.locator('svg[aria-label*="Gate history"]')).toBeVisible();
  });

  test('violations list: seeded last-violations.json renders severity badges + rows', async ({ page, context }) => {
    writeFileSync(
      HISTORY_PATH,
      JSON.stringify({
        runs: [
          {
            result: 'FAIL',
            durationMs: 5000,
            steps: [{ name: 'validate.ts', result: 'FAIL', durationMs: 5000 }],
            timestamp: '2026-04-14T10:00:00Z',
            mode: 'dev',
          },
        ],
      })
    );
    writeFileSync(
      VIOLATIONS_PATH,
      JSON.stringify({
        capturedAt: '2026-04-14T10:00:00Z',
        mode: 'dev',
        result: 'FAIL',
        violations: [
          { type: 'SECRET_COMMITTED', file: 'src/config.ts', message: 'API key leaked', line: 42 },
          { type: 'LAYER_VIOLATION', file: 'src/ui/Button.tsx', message: 'imports infrastructure', line: 3 },
          { type: 'FILE_SIZE', file: 'src/huge.tsx', message: '500 lines', line: 1 },
        ],
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');

    // Severity badges (count = 1 each)
    await expect(page.locator('text=SECRET_COMMITTED').first()).toBeVisible();
    await expect(page.locator('text=LAYER_VIOLATION').first()).toBeVisible();
    await expect(page.locator('text=FILE_SIZE').first()).toBeVisible();

    // Severity labels appear in badges
    await expect(page.locator('text=/^critical$/i').first()).toBeVisible();
    await expect(page.locator('text=/^major$/i').first()).toBeVisible();
    await expect(page.locator('text=/^minor$/i').first()).toBeVisible();
  });

  test('run-gate action: click → backend spawns validate.ts → disk file updated', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');

    const runGate = page.getByRole('button', { name: /\[ run gate \]/ });
    await expect(runGate).toBeVisible();
    await runGate.click();

    // Wait for the action-result panel to appear — it only shows up after fetch
    await expect(page.getByTestId('action-result')).toBeVisible({ timeout: 180_000 });

    // Disk side effects:
    //   - last-violations.json MUST exist (written unconditionally by run-gate route)
    //   - gate-history.json MUST exist with at least 1 run
    expect(existsSync(VIOLATIONS_PATH)).toBe(true);
    expect(existsSync(HISTORY_PATH)).toBe(true);

    const history = JSON.parse(readFileSync(HISTORY_PATH, 'utf-8'));
    expect(Array.isArray(history.runs)).toBe(true);
    expect(history.runs.length).toBeGreaterThanOrEqual(1);
    const lastRun = history.runs[history.runs.length - 1];
    expect(['PASS', 'FAIL', 'ERROR']).toContain(lastRun.result);
    expect(typeof lastRun.durationMs).toBe('number');
  });

  test('run-doctor action: click → inline result with checks rendered', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');

    const doctor = page.getByRole('button', { name: /\[ doctor \]/ });
    await expect(doctor).toBeVisible();
    await doctor.click();

    // Result panel appears with doctor-specific content
    const result = page.getByTestId('action-result');
    await expect(result).toBeVisible({ timeout: 60_000 });
    // Doctor output mentions "checks"
    await expect(result.locator('text=/checks/')).toBeVisible();
  });

  test('tab nav includes Governance and routes to it', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');
    await page.getByRole('link', { name: /\[ governance \]/ }).click();
    await expect(page).toHaveURL(/\/aidos\/governance/);
  });
});
