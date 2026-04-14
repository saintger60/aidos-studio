import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

/**
 * Checkpoint schema — matches ~/devos/core/orchestrator/checkpoint.mjs
 */
export interface CheckpointFailure {
  taskId: string;
  reason: string;
  timestamp: string;
  retryCount: number;
}

export interface CheckpointHistoryEntry {
  action: 'complete' | 'fail' | 'start' | string;
  taskId: string;
  reason?: string;
  timestamp: string;
}

export interface Checkpoint {
  completed: string[];
  failed: CheckpointFailure[];
  inProgress: string | null;
  history: CheckpointHistoryEntry[];
  startedAt: string | null;
  lastUpdated: string | null;
  totalCompleted: number;
  totalFailed: number;
}

const EMPTY: Checkpoint = {
  completed: [],
  failed: [],
  inProgress: null,
  history: [],
  startedAt: null,
  lastUpdated: null,
  totalCompleted: 0,
  totalFailed: 0,
};

export function loadCheckpoint(cwd: string = getProjectCwd()): Checkpoint {
  const path = join(cwd, '.aidos', 'checkpoint.json');
  if (!existsSync(path)) return { ...EMPTY };

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return { ...EMPTY };
  }
  if (!raw || typeof raw !== 'object') return { ...EMPTY };

  const obj = raw as Record<string, unknown>;
  const completed = Array.isArray(obj.completed)
    ? obj.completed.filter((c): c is string => typeof c === 'string')
    : [];
  const failed = Array.isArray(obj.failed) ? parseFailed(obj.failed) : [];
  const history = Array.isArray(obj.history) ? parseHistory(obj.history) : [];

  return {
    completed,
    failed,
    inProgress: typeof obj.inProgress === 'string' ? obj.inProgress : null,
    history,
    startedAt: typeof obj.startedAt === 'string' ? obj.startedAt : null,
    lastUpdated: typeof obj.lastUpdated === 'string' ? obj.lastUpdated : null,
    totalCompleted: completed.length,
    totalFailed: failed.length,
  };
}

function parseFailed(raw: unknown[]): CheckpointFailure[] {
  return raw
    .filter((f): f is Record<string, unknown> => !!f && typeof f === 'object')
    .map((f) => ({
      taskId: typeof f.taskId === 'string' ? f.taskId : 'unknown',
      reason: typeof f.reason === 'string' ? f.reason : '',
      timestamp: typeof f.timestamp === 'string' ? f.timestamp : '',
      retryCount: typeof f.retryCount === 'number' ? f.retryCount : 0,
    }));
}

function parseHistory(raw: unknown[]): CheckpointHistoryEntry[] {
  return raw
    .filter((h): h is Record<string, unknown> => !!h && typeof h === 'object')
    .map((h) => ({
      action: typeof h.action === 'string' ? h.action : 'unknown',
      taskId: typeof h.taskId === 'string' ? h.taskId : '',
      reason: typeof h.reason === 'string' ? h.reason : undefined,
      timestamp: typeof h.timestamp === 'string' ? h.timestamp : '',
    }));
}
