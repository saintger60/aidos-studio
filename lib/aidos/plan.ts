import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

type TaskStatus = 'todo' | 'in_progress' | 'done' | 'blocked';

export interface PlanTask {
  id: string;
  title: string;
  status: TaskStatus;
}

export interface PlanStory {
  id: string;
  title: string;
  tasks: PlanTask[];
}

export interface PlanEpic {
  id: string;
  title: string;
  stories: PlanStory[];
}

export interface PlanDecision {
  id: string;
  title: string;
  decision?: string;
  rationale?: string;
  alternatives?: string[];
  date?: string;
}

export interface PlanAmendment {
  id: string;
  date: string;
  description: string;
  reason: string;
  affectedTasks: string[];
  newTasks?: string[];
  adr?: string;
}

export interface PlanSummary {
  project: { name: string; description: string } | null;
  epics: PlanEpic[];
  decisions: PlanDecision[];
  amendments: PlanAmendment[];
  totals: {
    epics: number;
    stories: number;
    tasks: number;
    done: number;
    inProgress: number;
    blocked: number;
  };
}

function parseDecisions(raw: unknown): PlanDecision[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((d): d is Record<string, unknown> => !!d && typeof d === 'object')
    .map((d) => ({
      id: typeof d.id === 'string' ? d.id : '',
      title: typeof d.title === 'string' ? d.title : '',
      decision: typeof d.decision === 'string' ? d.decision : undefined,
      rationale: typeof d.rationale === 'string' ? d.rationale : undefined,
      alternatives: Array.isArray(d.alternatives)
        ? d.alternatives.filter((a): a is string => typeof a === 'string')
        : undefined,
      date: typeof d.date === 'string' ? d.date : undefined,
    }))
    .filter((d) => d.id && d.title);
}

function parseAmendments(raw: unknown): PlanAmendment[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((a): a is Record<string, unknown> => !!a && typeof a === 'object')
    .map((a) => ({
      id: typeof a.id === 'string' ? a.id : '',
      date: typeof a.date === 'string' ? a.date : '',
      description: typeof a.description === 'string' ? a.description : '',
      reason: typeof a.reason === 'string' ? a.reason : '',
      affectedTasks: Array.isArray(a.affectedTasks)
        ? a.affectedTasks.filter((t): t is string => typeof t === 'string')
        : [],
      newTasks: Array.isArray(a.newTasks)
        ? a.newTasks.filter((t): t is string => typeof t === 'string')
        : undefined,
      adr: typeof a.adr === 'string' ? a.adr : undefined,
    }))
    .filter((a) => a.id);
}

/**
 * Look up a task by its id across all epics/stories. Returns the task plus
 * the parent story/epic titles for display context. null if not found.
 */
export function findTaskById(
  plan: PlanSummary,
  id: string
): { task: PlanTask; story: PlanStory; epic: PlanEpic } | null {
  for (const epic of plan.epics) {
    for (const story of epic.stories) {
      const task = story.tasks.find((t) => t.id === id);
      if (task) return { task, story, epic };
    }
  }
  return null;
}

/**
 * Pick the first task whose status is 'todo', scanning in epic/story/task
 * declaration order. This is the naive "next runnable" — a proper scheduler
 * would respect dependsOn, but for the MVP card this is fine.
 */
export function findNextTodo(plan: PlanSummary): { task: PlanTask; story: PlanStory; epic: PlanEpic } | null {
  for (const epic of plan.epics) {
    for (const story of epic.stories) {
      const task = story.tasks.find((t) => t.status === 'todo');
      if (task) return { task, story, epic };
    }
  }
  return null;
}

export function loadPlan(cwd: string = getProjectCwd()): PlanSummary | null {
  const path = join(cwd, '.aidos', 'plan.json');
  if (!existsSync(path)) return null;
  try {
    const plan = JSON.parse(readFileSync(path, 'utf-8'));
    const epics: PlanEpic[] = (plan.epics ?? []).map((e: any) => ({
      id: e.id,
      title: e.title,
      stories: (e.stories ?? []).map((s: any) => ({
        id: s.id,
        title: s.title,
        tasks: (s.tasks ?? []).map((t: any) => ({
          id: t.id,
          title: t.description ?? t.title ?? '(no title)',
          status: (t.status ?? 'todo') as TaskStatus,
        })),
      })),
    }));

    let stories = 0;
    let tasks = 0;
    let done = 0;
    let inProgress = 0;
    let blocked = 0;
    for (const e of epics) {
      stories += e.stories.length;
      for (const s of e.stories) {
        for (const t of s.tasks) {
          tasks++;
          if (t.status === 'done') done++;
          else if (t.status === 'in_progress') inProgress++;
          else if (t.status === 'blocked') blocked++;
        }
      }
    }

    return {
      project: plan.project ?? null,
      epics,
      decisions: parseDecisions(plan.decisions),
      amendments: parseAmendments(plan.amendments),
      totals: { epics: epics.length, stories, tasks, done, inProgress, blocked },
    };
  } catch {
    return null;
  }
}
