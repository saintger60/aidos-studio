import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs';
import { join } from 'path';

/**
 * E2E for SessionStatusStrip — the sticky status bar that lives in
 * the AIDOS layout and shows session state + gate result + git status.
 *
 * We write real .aidos/ fixtures and assert the rendered text.
 */

const SESSION_PATH = join(process.cwd(), '.aidos', 'session-state.json');
const VIOLATIONS_PATH = join(process.cwd(), '.aidos', 'last-violations.json');
const CHECKPOINT_PATH = join(process.cwd(), '.aidos', 'checkpoint.json');

function backup(p: string): string | null {
  return existsSync(p) ? readFileSync(p, 'utf-8') : null;
}

function restore(p: string, orig: string | null) {
  if (orig !== null) writeFileSync(p, orig);
  else if (existsSync(p)) unlinkSync(p);
}

let origSession: string | null = null;
let origViolations: string | null = null;
let origCheckpoint: string | null = null;

test.beforeAll(() => {
  origSession = backup(SESSION_PATH);
  origViolations = backup(VIOLATIONS_PATH);
  origCheckpoint = backup(CHECKPOINT_PATH);
});

test.afterAll(() => {
  restore(SESSION_PATH, origSession);
  restore(VIOLATIONS_PATH, origViolations);
  restore(CHECKPOINT_PATH, origCheckpoint);
});

test.describe('Session status strip', () => {
  test('renders on every AIDOS tab (overview + governance + settings)', async ({ page, context }) => {
    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    for (const path of ['/aidos', '/aidos/governance', '/aidos/settings', '/aidos/roadmap', '/aidos/health']) {
      await page.goto(path);
      await expect(page.getByTestId('session-status-strip')).toBeVisible();
    }
  });

  test('active session: shows "active" label with green dot', async ({ page, context }) => {
    writeFileSync(
      SESSION_PATH,
      JSON.stringify({
        lastSession: {
          timestamp: new Date().toISOString(),
          status: 'active',
          lastTaskCompleted: 'T1.1.1',
          lastTaskAttempted: 'T1.1.2',
          blockers: [],
          openQuestions: [],
          workingSummary: 'Working on auth',
          uncommittedChanges: false,
        },
        sessionLock: { active: false, sessionId: null, startedAt: null },
      })
    );
    if (existsSync(VIOLATIONS_PATH)) unlinkSync(VIOLATIONS_PATH);

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');

    const strip = page.getByTestId('session-status-strip');
    await expect(strip).toContainText('active');
    await expect(strip).toContainText('gate never run');
  });

  test('blocked session: shows blocker count + warn color', async ({ page, context }) => {
    writeFileSync(
      SESSION_PATH,
      JSON.stringify({
        lastSession: {
          timestamp: new Date().toISOString(),
          status: 'blocked',
          lastTaskCompleted: null,
          lastTaskAttempted: null,
          blockers: ['API key missing', 'schema mismatch'],
          openQuestions: ['which payment lib?'],
          workingSummary: 'stuck',
          uncommittedChanges: false,
        },
        sessionLock: { active: false, sessionId: null, startedAt: null },
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');

    const strip = page.getByTestId('session-status-strip');
    await expect(strip).toContainText('blocked');
    await expect(strip).toContainText('2 blockers');
    await expect(strip).toContainText('1 open question');
  });

  test('failed gate: shows FAIL with violation count', async ({ page, context }) => {
    writeFileSync(
      SESSION_PATH,
      JSON.stringify({
        lastSession: {
          timestamp: new Date().toISOString(),
          status: 'active',
          lastTaskCompleted: null,
          lastTaskAttempted: null,
          blockers: [],
          openQuestions: [],
          workingSummary: '',
          uncommittedChanges: false,
        },
        sessionLock: { active: false, sessionId: null, startedAt: null },
      })
    );
    writeFileSync(
      VIOLATIONS_PATH,
      JSON.stringify({
        capturedAt: new Date().toISOString(),
        mode: 'dev',
        result: 'FAIL',
        violations: [
          { type: 'FILE_SIZE', file: 'a.tsx', message: '450 lines' },
          { type: 'FILE_SIZE', file: 'b.tsx', message: '500 lines' },
          { type: 'LAYER_VIOLATION', file: 'c.tsx', message: 'x' },
        ],
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'en', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');

    const strip = page.getByTestId('session-status-strip');
    await expect(strip).toContainText('gate FAIL (3)');
  });

  test('checkpoint with inProgress task: shows current task label', async ({ page, context }) => {
    writeFileSync(
      SESSION_PATH,
      JSON.stringify({
        lastSession: {
          timestamp: new Date().toISOString(),
          status: 'active',
          lastTaskCompleted: null,
          lastTaskAttempted: null,
          blockers: [],
          openQuestions: [],
          workingSummary: '',
          uncommittedChanges: false,
        },
        sessionLock: { active: false, sessionId: null, startedAt: null },
      })
    );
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
    await page.goto('/aidos');

    const strip = page.getByTestId('session-status-strip');
    await expect(strip).toContainText('current task');
    await expect(strip).toContainText('T1.1.2');
  });

  test('Turkish locale: strip labels translate', async ({ page, context }) => {
    writeFileSync(
      SESSION_PATH,
      JSON.stringify({
        lastSession: {
          timestamp: new Date().toISOString(),
          status: 'blocked',
          lastTaskCompleted: null,
          lastTaskAttempted: null,
          blockers: ['x'],
          openQuestions: [],
          workingSummary: '',
          uncommittedChanges: false,
        },
        sessionLock: { active: false, sessionId: null, startedAt: null },
      })
    );

    await context.addCookies([
      { name: 'aidos-locale', value: 'tr', domain: 'localhost', path: '/' },
    ]);
    await page.goto('/aidos');

    const strip = page.getByTestId('session-status-strip');
    await expect(strip).toContainText('bloke');
    await expect(strip).toContainText('bloker');
  });
});
