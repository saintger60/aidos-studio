import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { findTaskById, findNextTodo, loadPlan, type PlanSummary } from '@/lib/aidos/plan';

function makePlan(): PlanSummary {
  return {
    project: { name: 'Test', description: 'test' },
    decisions: [],
    amendments: [],
    epics: [
      {
        id: 'E1',
        title: 'Auth',
        stories: [
          {
            id: 'S1.1',
            title: 'Login',
            tasks: [
              { id: 'T1.1.1', title: 'Create login page', status: 'done' },
              { id: 'T1.1.2', title: 'Wire up API', status: 'in_progress' },
              { id: 'T1.1.3', title: 'Add validation', status: 'todo' },
            ],
          },
          {
            id: 'S1.2',
            title: 'Signup',
            tasks: [
              { id: 'T1.2.1', title: 'Create signup form', status: 'todo' },
              { id: 'T1.2.2', title: 'Email verify', status: 'blocked' },
            ],
          },
        ],
      },
      {
        id: 'E2',
        title: 'Dashboard',
        stories: [
          {
            id: 'S2.1',
            title: 'Overview',
            tasks: [{ id: 'T2.1.1', title: 'Layout', status: 'todo' }],
          },
        ],
      },
    ],
    totals: { epics: 2, stories: 3, tasks: 6, done: 1, inProgress: 1, blocked: 1 },
  };
}

describe('findTaskById', () => {
  it('finds a task + returns parent story/epic context', () => {
    const plan = makePlan();
    const found = findTaskById(plan, 'T1.1.2');
    expect(found).not.toBeNull();
    expect(found?.task.title).toBe('Wire up API');
    expect(found?.task.status).toBe('in_progress');
    expect(found?.story.id).toBe('S1.1');
    expect(found?.epic.id).toBe('E1');
  });

  it('finds a deeply-nested task in a later epic', () => {
    const plan = makePlan();
    const found = findTaskById(plan, 'T2.1.1');
    expect(found?.epic.id).toBe('E2');
    expect(found?.story.id).toBe('S2.1');
  });

  it('returns null for unknown id', () => {
    const plan = makePlan();
    expect(findTaskById(plan, 'T99.99.99')).toBeNull();
  });
});

describe('findNextTodo', () => {
  it('returns the first task in todo status, ignoring in_progress/done/blocked', () => {
    const plan = makePlan();
    const next = findNextTodo(plan);
    expect(next?.task.id).toBe('T1.1.3'); // first todo after done+in_progress
  });

  it('returns null when everything is done', () => {
    const plan = makePlan();
    // Mark all tasks as done
    for (const e of plan.epics) for (const s of e.stories) for (const t of s.tasks) t.status = 'done';
    expect(findNextTodo(plan)).toBeNull();
  });

  it('skips blocked tasks', () => {
    const plan = makePlan();
    // Kill all todos, leave only blocked
    for (const e of plan.epics) for (const s of e.stories) {
      for (const t of s.tasks) {
        if (t.status === 'todo') t.status = 'done';
      }
    }
    // Only T1.2.2 (blocked) and done ones remain
    expect(findNextTodo(plan)).toBeNull();
  });
});

describe('loadPlan: decisions + amendments', () => {
  let dir: string;

  beforeEach(() => {
    dir = join(tmpdir(), `aidos-plan-test-${Date.now()}-${Math.random()}`);
    mkdirSync(join(dir, '.aidos'), { recursive: true });
  });

  afterEach(() => {
    if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  });

  it('parses decisions array from plan.json', () => {
    writeFileSync(
      join(dir, '.aidos', 'plan.json'),
      JSON.stringify({
        project: { name: 'x', description: 'y', domain: 'saas', targetUsers: 'devs' },
        platforms: ['web'],
        stack: {},
        architecture: { pattern: 'clean', repoStrategy: 'monorepo' },
        epics: [],
        decisions: [
          {
            id: 'ADR-007',
            title: 'Use JWT for auth',
            decision: 'Chose JWT',
            rationale: 'Multi-region stateless',
            alternatives: ['session cookies', 'oauth tokens'],
            date: '2026-04-10',
          },
        ],
      })
    );
    const plan = loadPlan(dir)!;
    expect(plan.decisions).toHaveLength(1);
    expect(plan.decisions[0]).toMatchObject({
      id: 'ADR-007',
      title: 'Use JWT for auth',
      decision: 'Chose JWT',
    });
    expect(plan.decisions[0].alternatives).toHaveLength(2);
  });

  it('parses amendments array from plan.json', () => {
    writeFileSync(
      join(dir, '.aidos', 'plan.json'),
      JSON.stringify({
        project: { name: 'x', description: 'y', domain: 'saas', targetUsers: 'devs' },
        platforms: ['web'],
        stack: {},
        architecture: { pattern: 'clean', repoStrategy: 'monorepo' },
        epics: [],
        amendments: [
          {
            id: 'AMD-001',
            date: '2026-04-12',
            description: 'Switched from Supabase to Postgres direct',
            reason: 'Client already owns a managed Postgres',
            affectedTasks: ['T1.2.1', 'T1.2.3'],
            newTasks: ['T1.2.4'],
            adr: 'ADR-011',
          },
        ],
      })
    );
    const plan = loadPlan(dir)!;
    expect(plan.amendments).toHaveLength(1);
    expect(plan.amendments[0]).toMatchObject({
      id: 'AMD-001',
      affectedTasks: ['T1.2.1', 'T1.2.3'],
      adr: 'ADR-011',
    });
  });

  it('missing decisions/amendments → empty arrays', () => {
    writeFileSync(
      join(dir, '.aidos', 'plan.json'),
      JSON.stringify({
        project: { name: 'x', description: 'y', domain: 'saas', targetUsers: 'devs' },
        platforms: ['web'],
        stack: {},
        architecture: { pattern: 'clean', repoStrategy: 'monorepo' },
        epics: [],
      })
    );
    const plan = loadPlan(dir)!;
    expect(plan.decisions).toEqual([]);
    expect(plan.amendments).toEqual([]);
  });
});
