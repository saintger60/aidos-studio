import { test, expect } from '@playwright/test';
import {
  readFileSync,
  writeFileSync,
  existsSync,
  unlinkSync,
  readdirSync,
  mkdirSync,
  rmSync,
} from 'fs';
import { join } from 'path';

/**
 * E2E for Roadmap decisions + amendments + save-decision flow.
 */

const PLAN_PATH = join(process.cwd(), '.aidos', 'plan.json');
const MEMORY_DIR = join(process.cwd(), '.aidos', 'memory');
const INDEX_PATH = join(MEMORY_DIR, 'index.json');
const DECISIONS_DIR = join(MEMORY_DIR, 'decisions');

let origPlan: string | null = null;
let origIndex: string | null = null;
let origDecisionFiles: string[] = [];

test.beforeAll(() => {
  origPlan = existsSync(PLAN_PATH) ? readFileSync(PLAN_PATH, 'utf-8') : null;
  origIndex = existsSync(INDEX_PATH) ? readFileSync(INDEX_PATH, 'utf-8') : null;
  if (existsSync(DECISIONS_DIR)) {
    origDecisionFiles = readdirSync(DECISIONS_DIR);
  }
});

test.afterAll(() => {
  // Restore plan.json
  if (origPlan !== null) writeFileSync(PLAN_PATH, origPlan);
  else if (existsSync(PLAN_PATH)) unlinkSync(PLAN_PATH);

  // Restore memory/index.json
  if (origIndex !== null) writeFileSync(INDEX_PATH, origIndex);
  else if (existsSync(INDEX_PATH)) unlinkSync(INDEX_PATH);

  // Remove any decision files that weren't there originally
  if (existsSync(DECISIONS_DIR)) {
    for (const f of readdirSync(DECISIONS_DIR)) {
      if (!origDecisionFiles.includes(f)) {
        unlinkSync(join(DECISIONS_DIR, f));
      }
    }
  }
});

test.beforeEach(() => {
  // Start each test with a clean memory + no plan
  if (existsSync(PLAN_PATH)) unlinkSync(PLAN_PATH);
  if (existsSync(INDEX_PATH)) unlinkSync(INDEX_PATH);
  if (existsSync(DECISIONS_DIR)) {
    for (const f of readdirSync(DECISIONS_DIR)) {
      if (!origDecisionFiles.includes(f)) {
        unlinkSync(join(DECISIONS_DIR, f));
      }
    }
  } else {
    mkdirSync(DECISIONS_DIR, { recursive: true });
  }
});

test.describe('Decisions list', () => {
  test('no plan, no memory → empty state + form still visible', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    await expect(page.getByTestId('decisions-empty')).toBeVisible();
    await expect(page.getByTestId('save-decision-form')).toBeVisible();
  });

  test('plan.decisions renders as ADR cards', async ({ page, context }) => {
    writeFileSync(
      PLAN_PATH,
      JSON.stringify({
        version: '1.0',
        project: { name: 'T', description: 'x', domain: 'saas', targetUsers: 'devs' },
        platforms: ['web'],
        stack: {},
        architecture: { pattern: 'clean', repoStrategy: 'monorepo' },
        epics: [],
        decisions: [
          {
            id: 'ADR-005',
            title: 'Use JWT for auth',
            decision: 'Chose JWT over session cookies',
            rationale: 'Multi-region stateless scaling',
            alternatives: ['session cookies', 'opaque tokens'],
            date: '2026-04-10',
          },
        ],
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    const card = page.getByTestId('decision-ADR-005');
    await expect(card).toBeVisible();
    await expect(card).toContainText('Use JWT for auth');
    await expect(card).toContainText('Multi-region stateless scaling');
    await expect(card).toContainText('session cookies');
    await expect(card).toContainText('opaque tokens');
    await expect(card).toContainText('plan.json');
  });

  test('memory decisions from disk scan (no index.json) render too', async ({ page, context }) => {
    // Write a raw ADR file directly
    writeFileSync(
      join(DECISIONS_DIR, 'ADR-042-use-zod-for-validation.md'),
      [
        '---',
        'id: ADR-042',
        'title: "Use Zod for validation"',
        'date: 2026-04-14',
        '---',
        '',
        '# Use Zod for validation',
        '',
        'Schema-first boundary parsing.',
      ].join('\n')
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    const card = page.getByTestId('decision-ADR-042');
    await expect(card).toBeVisible();
    await expect(card).toContainText('use zod for validation');
    await expect(card).toContainText('.aidos/memory');
  });
});

test.describe('Amendments timeline', () => {
  test('plan without amendments: timeline panel not visible', async ({ page, context }) => {
    writeFileSync(
      PLAN_PATH,
      JSON.stringify({
        version: '1.0',
        project: { name: 'T', description: 'x', domain: 'saas', targetUsers: 'devs' },
        platforms: ['web'],
        stack: {},
        architecture: { pattern: 'clean', repoStrategy: 'monorepo' },
        epics: [],
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    // amendments-list test id should not exist
    await expect(page.getByTestId('amendments-list')).toHaveCount(0);
  });

  test('plan.amendments renders as chronological timeline', async ({ page, context }) => {
    writeFileSync(
      PLAN_PATH,
      JSON.stringify({
        version: '1.0',
        project: { name: 'T', description: 'x', domain: 'saas', targetUsers: 'devs' },
        platforms: ['web'],
        stack: {},
        architecture: { pattern: 'clean', repoStrategy: 'monorepo' },
        epics: [],
        amendments: [
          {
            id: 'AMD-001',
            date: '2026-04-10',
            description: 'Switched from Supabase to managed Postgres',
            reason: 'Client already has a Postgres instance',
            affectedTasks: ['T1.2.1', 'T1.2.3'],
            newTasks: ['T1.2.4'],
            adr: 'ADR-011',
          },
          {
            id: 'AMD-002',
            date: '2026-04-12',
            description: 'Added Stripe payment flow',
            reason: 'New MVP requirement',
            affectedTasks: ['T3.1.1'],
          },
        ],
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    const list = page.getByTestId('amendments-list');
    await expect(list).toBeVisible();

    await expect(page.getByTestId('amendment-AMD-001')).toContainText('Switched from Supabase');
    await expect(page.getByTestId('amendment-AMD-001')).toContainText('T1.2.1');
    await expect(page.getByTestId('amendment-AMD-001')).toContainText('T1.2.4');
    await expect(page.getByTestId('amendment-AMD-001')).toContainText('ADR-011');

    await expect(page.getByTestId('amendment-AMD-002')).toContainText('Added Stripe');
  });
});

test.describe('Save decision form', () => {
  test('happy path: submit form → writes ADR to disk → success message', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    const form = page.getByTestId('save-decision-form');
    await expect(form).toBeVisible();

    await page.getByTestId('save-decision-decision-input').fill('Use JWT for authentication');
    await page
      .getByTestId('save-decision-rationale-input')
      .fill('Stateless scaling across multiple regions is easier with JWT than with session cookies.');
    await page.getByTestId('save-decision-submit').click();

    const successBadge = page.getByTestId('save-decision-success');
    await expect(successBadge).toBeVisible({ timeout: 10_000 });
    await expect(successBadge).toContainText('ADR-');

    // Disk: at least one new ADR file exists
    const files = readdirSync(DECISIONS_DIR);
    const adrFiles = files.filter((f) => f.startsWith('ADR-') && f.endsWith('.md'));
    expect(adrFiles.length).toBeGreaterThan(0);

    // And index.json was updated
    expect(existsSync(INDEX_PATH)).toBe(true);
    const index = JSON.parse(readFileSync(INDEX_PATH, 'utf-8'));
    expect(index.decisions.length).toBeGreaterThan(0);
    expect(index.decisions[0].title).toBe('Use JWT for authentication');
  });

  test('validation: empty fields → inline error', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    await page.getByTestId('save-decision-submit').click();
    await expect(page.getByTestId('save-decision-error')).toBeVisible();
  });

  test('auto-increment: two saves produce ADR-001 then ADR-002', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    await page.getByTestId('save-decision-decision-input').fill('First decision');
    await page.getByTestId('save-decision-rationale-input').fill('First rationale here.');
    await page.getByTestId('save-decision-submit').click();
    await expect(page.getByTestId('save-decision-success')).toContainText('ADR-001');

    await page.getByTestId('save-decision-decision-input').fill('Second decision');
    await page.getByTestId('save-decision-rationale-input').fill('Second rationale here.');
    await page.getByTestId('save-decision-submit').click();
    await expect(page.getByTestId('save-decision-success')).toContainText('ADR-002');

    // Both files exist on disk
    const files = readdirSync(DECISIONS_DIR).filter((f) => f.startsWith('ADR-'));
    expect(files.length).toBeGreaterThanOrEqual(2);
  });

  test('Turkish locale: form labels translate', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'tr', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    await expect(page.locator('text=karar').first()).toBeVisible();
    await expect(page.locator('text=gerekçe').first()).toBeVisible();
    await expect(page.locator('text=/\\[ kaydet \\]/')).toBeVisible();
  });
});
