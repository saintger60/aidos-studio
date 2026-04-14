import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

/**
 * Gate history schema — matches ~/devos/core/reporting/gate-reporter.mjs
 *
 * One "run" is one full gate invocation. Each step inside the run is a
 * single check (lint, tsc, unit tests, e2e, etc).
 */
export interface GateStep {
  name: string;
  result: 'PASS' | 'FAIL';
  durationMs: number;
}

export interface GateRun {
  result: 'PASS' | 'FAIL' | 'ERROR';
  durationMs: number;
  steps: GateStep[];
  timestamp: string;
  mode: 'dev' | 'fast' | 'full' | string;
}

export interface GateHistory {
  runs: GateRun[];
  lastRun: GateRun | null;
  passRate: number; // 0..1
  totalRuns: number;
  avgDurationMs: number;
  failingSteps: Array<{ step: string; failCount: number }>;
}

const EMPTY_HISTORY: GateHistory = {
  runs: [],
  lastRun: null,
  passRate: 0,
  totalRuns: 0,
  avgDurationMs: 0,
  failingSteps: [],
};

export function loadGateHistory(cwd: string = getProjectCwd()): GateHistory {
  const path = join(cwd, '.aidos', 'gate-history.json');
  if (!existsSync(path)) return EMPTY_HISTORY;

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return EMPTY_HISTORY;
  }

  const runs: GateRun[] = parseRuns(raw);
  if (runs.length === 0) return EMPTY_HISTORY;

  const passCount = runs.filter((r) => r.result === 'PASS').length;
  const totalDuration = runs.reduce((sum, r) => sum + (r.durationMs || 0), 0);
  const failingSteps = aggregateFailingSteps(runs);

  return {
    runs,
    lastRun: runs[runs.length - 1] ?? null,
    passRate: runs.length > 0 ? passCount / runs.length : 0,
    totalRuns: runs.length,
    avgDurationMs: runs.length > 0 ? Math.round(totalDuration / runs.length) : 0,
    failingSteps,
  };
}

function parseRuns(raw: unknown): GateRun[] {
  if (!raw || typeof raw !== 'object') return [];
  const maybeRuns = (raw as { runs?: unknown }).runs;
  if (!Array.isArray(maybeRuns)) return [];

  return maybeRuns
    .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
    .map((r) => ({
      result: normalizeResult(r.result),
      durationMs: typeof r.durationMs === 'number' ? r.durationMs : 0,
      steps: Array.isArray(r.steps) ? parseSteps(r.steps) : [],
      timestamp: typeof r.timestamp === 'string' ? r.timestamp : '',
      mode: typeof r.mode === 'string' ? r.mode : 'unknown',
    }));
}

function parseSteps(raw: unknown[]): GateStep[] {
  return raw
    .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
    .map((s) => ({
      name: typeof s.name === 'string' ? s.name : 'unknown',
      result: s.result === 'FAIL' ? 'FAIL' : 'PASS',
      durationMs: typeof s.durationMs === 'number' ? s.durationMs : 0,
    }));
}

function normalizeResult(r: unknown): GateRun['result'] {
  if (r === 'PASS') return 'PASS';
  if (r === 'FAIL') return 'FAIL';
  return 'ERROR';
}

function aggregateFailingSteps(runs: GateRun[]): Array<{ step: string; failCount: number }> {
  const counts = new Map<string, number>();
  for (const run of runs) {
    for (const step of run.steps) {
      if (step.result === 'FAIL') {
        counts.set(step.name, (counts.get(step.name) ?? 0) + 1);
      }
    }
  }
  return Array.from(counts.entries())
    .map(([step, failCount]) => ({ step, failCount }))
    .sort((a, b) => b.failCount - a.failCount)
    .slice(0, 5);
}
