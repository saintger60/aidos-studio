import { loadSessionState, type SessionState, type SessionStatus } from './session';
import { loadGitStatus, type GitStatus } from './git';
import { loadLastViolations, type LastViolations } from './violations';
import { loadCheckpoint, type Checkpoint } from './checkpoint';
import { getProjectCwd } from './cwd';

/**
 * Compact status summary for the sticky session strip.
 * Aggregates the 4 most-useful signals in one cheap server-side read
 * so the strip can render without blocking on heavy operations.
 */
export interface SessionSummary {
  sessionStatus: SessionStatus | 'unknown';
  sessionLocked: boolean;
  blockerCount: number;
  openQuestionCount: number;
  uncommittedChanges: number;
  gitBranch: string | null;
  ahead: number;
  behind: number;
  lastGateResult: 'PASS' | 'FAIL' | 'ERROR' | null;
  lastGateCount: number;
  lastGateAt: string | null;
  currentTask: string | null;
  failedTaskCount: number;
}

export interface RawSources {
  session: SessionState | null;
  git: GitStatus | null;
  violations: LastViolations;
  checkpoint: Checkpoint;
}

export function buildSessionSummary(sources: RawSources): SessionSummary {
  const { session, git, violations, checkpoint } = sources;
  const ls = session?.lastSession;

  return {
    sessionStatus: ls?.status ?? 'unknown',
    sessionLocked: session?.sessionLock.active ?? false,
    blockerCount: ls?.blockers?.length ?? 0,
    openQuestionCount: ls?.openQuestions?.length ?? 0,
    uncommittedChanges: git?.uncommitted ?? 0,
    gitBranch: git?.branch ?? null,
    ahead: git?.ahead ?? 0,
    behind: git?.behind ?? 0,
    lastGateResult: violations.result,
    lastGateCount: violations.totalCount,
    lastGateAt: violations.capturedAt,
    currentTask: checkpoint.inProgress,
    failedTaskCount: checkpoint.totalFailed,
  };
}

/**
 * One-shot loader — call from Server Components inside the AIDOS layout.
 */
export function loadSessionSummary(cwd: string = getProjectCwd()): SessionSummary {
  return buildSessionSummary({
    session: loadSessionState(cwd),
    git: loadGitStatus(cwd),
    violations: loadLastViolations(cwd),
    checkpoint: loadCheckpoint(cwd),
  });
}
