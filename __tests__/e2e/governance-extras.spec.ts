import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs';
import { join } from 'path';

/**
 * E2E for Round 3 additions:
 *   - Env drift table on Governance tab
 *   - Secret scan result panel on Governance tab
 *   - Quality score gauge + runner on Overview tab
 */

const ENV_PATH = join(process.cwd(), '.env');
const ENV_EXAMPLE_PATH = join(process.cwd(), '.env.example');
const SCAN_PATH = join(process.cwd(), '.aidos', 'last-secret-scan.json');
const QUALITY_PATH = join(process.cwd(), '.aidos', 'last-quality-score.json');

let origEnv: string | null = null;
let origEnvExample: string | null = null;
let origScan: string | null = null;
let origQuality: string | null = null;

test.beforeAll(() => {
  origEnv = existsSync(ENV_PATH) ? readFileSync(ENV_PATH, 'utf-8') : null;
  origEnvExample = existsSync(ENV_EXAMPLE_PATH) ? readFileSync(ENV_EXAMPLE_PATH, 'utf-8') : null;
  origScan = existsSync(SCAN_PATH) ? readFileSync(SCAN_PATH, 'utf-8') : null;
  origQuality = existsSync(QUALITY_PATH) ? readFileSync(QUALITY_PATH, 'utf-8') : null;
});

test.afterAll(() => {
  function restore(p: string, orig: string | null) {
    if (orig !== null) writeFileSync(p, orig);
    else if (existsSync(p)) unlinkSync(p);
  }
  restore(ENV_PATH, origEnv);
  restore(ENV_EXAMPLE_PATH, origEnvExample);
  restore(SCAN_PATH, origScan);
  restore(QUALITY_PATH, origQuality);
});

test.beforeEach(() => {
  // Clean slate per test
  if (existsSync(ENV_PATH)) unlinkSync(ENV_PATH);
  if (existsSync(ENV_EXAMPLE_PATH)) unlinkSync(ENV_EXAMPLE_PATH);
  if (existsSync(SCAN_PATH)) unlinkSync(SCAN_PATH);
  if (existsSync(QUALITY_PATH)) unlinkSync(QUALITY_PATH);
});

test.describe('Env drift table', () => {
  test('no .env.example → "no canonical list" message', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');
    await expect(page.getByTestId('env-drift-no-example')).toBeVisible();
  });

  test('example matches env exactly → clean state', async ({ page, context }) => {
    writeFileSync(ENV_EXAMPLE_PATH, 'DATABASE_URL=\nSTRIPE_KEY=\n');
    writeFileSync(ENV_PATH, 'DATABASE_URL=postgres://x\nSTRIPE_KEY=sk_test\n');

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');

    await expect(page.getByTestId('env-drift-clean')).toBeVisible();
    await expect(page.getByTestId('env-drift-clean')).toContainText('all required env vars');
  });

  test('missing + extra keys → dirty state with both sections', async ({ page, context }) => {
    writeFileSync(ENV_EXAMPLE_PATH, 'DATABASE_URL=\nSTRIPE_KEY=\nOPENAI_KEY=\n');
    writeFileSync(ENV_PATH, 'DATABASE_URL=x\nDEBUG=true\n');

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');

    const dirty = page.getByTestId('env-drift-dirty');
    await expect(dirty).toBeVisible();
    // Missing: STRIPE_KEY, OPENAI_KEY
    await expect(dirty).toContainText('STRIPE_KEY');
    await expect(dirty).toContainText('OPENAI_KEY');
    // Extra: DEBUG
    await expect(dirty).toContainText('DEBUG');
  });
});

test.describe('Secret scan result', () => {
  test('never run → onboarding message', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');
    await expect(page.getByTestId('secret-scan-never')).toBeVisible();
  });

  test('clean scan → "no secrets found" message', async ({ page, context }) => {
    writeFileSync(
      SCAN_PATH,
      JSON.stringify({
        capturedAt: new Date().toISOString(),
        exitCode: 0,
        clean: true,
        findings: [],
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');
    await expect(page.getByTestId('secret-scan-clean')).toBeVisible();
  });

  test('findings present → findings listed', async ({ page, context }) => {
    writeFileSync(
      SCAN_PATH,
      JSON.stringify({
        capturedAt: new Date().toISOString(),
        exitCode: 1,
        clean: false,
        findings: [
          'src/config.ts:42 — API_KEY leaked',
          '.env:5 — STRIPE_SECRET exposed',
        ],
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/governance');

    const dirty = page.getByTestId('secret-scan-dirty');
    await expect(dirty).toBeVisible();
    await expect(dirty).toContainText('2 suspicious findings');
    await expect(dirty).toContainText('API_KEY leaked');
    await expect(dirty).toContainText('STRIPE_SECRET exposed');
  });
});

test.describe('Quality score gauge', () => {
  test('never measured → dash + onboarding text on Overview', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');

    const meta = page.getByTestId('quality-score-meta');
    await expect(meta).toBeVisible();
    await expect(meta).toContainText('not measured');
  });

  test('seeded score → gauge shows score + grade + categories', async ({ page, context }) => {
    writeFileSync(
      QUALITY_PATH,
      JSON.stringify({
        capturedAt: new Date().toISOString(),
        score: 87,
        categories: [
          {
            name: 'security',
            score: 18,
            max: 20,
            pct: 90,
            checks: [{ name: 'no-secrets', pass: true }],
          },
          {
            name: 'architecture',
            score: 12,
            max: 20,
            pct: 60,
            checks: [{ name: 'layer-rules', pass: false }],
          },
        ],
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');

    // SVG gauge rendered with score label
    await expect(page.locator('svg[aria-label*="Quality score 87"]')).toBeVisible();

    const meta = page.getByTestId('quality-score-meta');
    await expect(meta).toContainText('B — good');
    await expect(meta).toContainText('security');
    await expect(meta).toContainText('architecture');
  });

  test('runner button triggers quality-score action → result panel', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');

    const button = page.getByRole('button', { name: /\[ calculate score \]/ });
    await expect(button).toBeVisible();
    await button.click();

    // Result panel should appear — quality-score.mjs may succeed or fail in
    // an unconfigured project; we only require that the panel renders a
    // clear response to the user.
    const result = page.getByTestId('quality-score-result');
    await expect(result).toBeVisible({ timeout: 90_000 });
  });

  test('seeded low score → D grade styling', async ({ page, context }) => {
    writeFileSync(
      QUALITY_PATH,
      JSON.stringify({
        capturedAt: new Date().toISOString(),
        score: 42,
        categories: [],
      })
    );
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');

    const meta = page.getByTestId('quality-score-meta');
    await expect(meta).toContainText('D — poor');
  });
});
