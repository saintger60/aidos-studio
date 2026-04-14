import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs';
import { join } from 'path';

/**
 * E2E for the Roadmap Task Spotlight cards (current + next).
 */

const PLAN_PATH = join(process.cwd(), '.aidos', 'plan.json');
const CHECKPOINT_PATH = join(process.cwd(), '.aidos', 'checkpoint.json');

let origPlan: string | null = null;
let origCheckpoint: string | null = null;

test.beforeAll(() => {
  origPlan = existsSync(PLAN_PATH) ? readFileSync(PLAN_PATH, 'utf-8') : null;
  origCheckpoint = existsSync(CHECKPOINT_PATH) ? readFileSync(CHECKPOINT_PATH, 'utf-8') : null;
});

test.afterAll(() => {
  if (origPlan !== null) writeFileSync(PLAN_PATH, origPlan);
  else if (existsSync(PLAN_PATH)) unlinkSync(PLAN_PATH);

  if (origCheckpoint !== null) writeFileSync(CHECKPOINT_PATH, origCheckpoint);
  else if (existsSync(CHECKPOINT_PATH)) unlinkSync(CHECKPOINT_PATH);
});

test.beforeEach(() => {
  writeFileSync(
    PLAN_PATH,
    JSON.stringify({
      version: '1.0',
      project: { name: 'Test', description: 'x', domain: 'saas', targetUsers: 'devs' },
      epics: [
        {
          id: 'E1',
          title: 'Auth',
          stories: [
            {
              id: 'S1.1',
              title: 'Login',
              tasks: [
                { id: 'T1.1.1', description: 'Create login page', status: 'done' },
                { id: 'T1.1.2', description: 'Wire up API endpoint', status: 'in_progress' },
                { id: 'T1.1.3', description: 'Add client-side validation', status: 'todo' },
              ],
            },
          ],
        },
      ],
    })
  );
});

test.afterEach(() => {
  if (existsSync(CHECKPOINT_PATH)) unlinkSync(CHECKPOINT_PATH);
});

test.describe('Roadmap task spotlight', () => {
  test('with in-progress task: current card shows it + next is next todo', async ({ page, context }) => {
    writeFileSync(
      CHECKPOINT_PATH,
      JSON.stringify({
        completed: ['T1.1.1'],
        failed: [],
        inProgress: 'T1.1.2',
        history: [],
        startedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    const current = page.getByTestId('current-task-card');
    await expect(current).toBeVisible();
    await expect(current).toContainText('Wire up API endpoint');
    await expect(current).toContainText('T1.1.2');

    const next = page.getByTestId('next-task-card');
    await expect(next).toBeVisible();
    await expect(next).toContainText('Add client-side validation');
    await expect(next).toContainText('T1.1.3');
  });

  test('no checkpoint: current shows idle, next still finds first todo', async ({ page, context }) => {
    // No checkpoint file — fresh project
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    const current = page.getByTestId('current-task-card');
    await expect(current).toContainText('no task currently in progress');

    const next = page.getByTestId('next-task-card');
    // T1.1.3 is the only todo (T1.1.1=done, T1.1.2=in_progress)
    await expect(next).toContainText('Add client-side validation');
  });

  test('failed attempts: banner appears below spotlight', async ({ page, context }) => {
    writeFileSync(
      CHECKPOINT_PATH,
      JSON.stringify({
        completed: [],
        failed: [
          { taskId: 'T1.1.1', reason: 'build broke', timestamp: '2026-04-14T10:00:00Z', retryCount: 2 },
        ],
        inProgress: null,
        history: [],
        startedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    await expect(page.locator('text=/previously failed/')).toBeVisible();
    await expect(page.locator('text=build broke').first()).toBeVisible();
    await expect(page.locator('text=/retried 2×/')).toBeVisible();
  });

  test('checkpoint points at unknown task: shows orphan message', async ({ page, context }) => {
    writeFileSync(
      CHECKPOINT_PATH,
      JSON.stringify({
        completed: [],
        failed: [],
        inProgress: 'T99.99.99',
        history: [],
        startedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    const current = page.getByTestId('current-task-card');
    await expect(current).toContainText('not in plan');
    await expect(current).toContainText('T99.99.99');
  });

  test('Turkish locale: spotlight labels translate', async ({ page, context }) => {
    writeFileSync(
      CHECKPOINT_PATH,
      JSON.stringify({
        completed: [],
        failed: [],
        inProgress: 'T1.1.2',
        history: [],
        startedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'tr', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos/roadmap');

    await expect(page.getByTestId('current-task-card')).toContainText('aktif task');
    await expect(page.getByTestId('next-task-card')).toContainText('sıradaki');
  });
});
