import { describe, it, expect } from 'vitest';
import { buildSessionSummary, type RawSources } from '@/lib/aidos/session-summary';
import type { SessionState } from '@/lib/aidos/session';
import type { GitStatus } from '@/lib/aidos/git';
import type { LastViolations } from '@/lib/aidos/violations';
import type { Checkpoint } from '@/lib/aidos/checkpoint';

function makeSession(partial: Partial<SessionState['lastSession']> = {}): SessionState {
  return {
    lastSession: {
      timestamp: '2026-04-14T10:00:00Z',
      status: 'active',
      lastTaskCompleted: null,
      lastTaskAttempted: null,
      blockers: [],
      openQuestions: [],
      workingSummary: '',
      uncommittedChanges: false,
      ...partial,
    },
    sessionLock: { active: false, sessionId: null, startedAt: null },
  };
}

function makeGit(partial: Partial<GitStatus> = {}): GitStatus {
  return {
    branch: 'main',
    uncommitted: 0,
    ahead: 0,
    behind: 0,
    lastCommit: null,
    ...partial,
  };
}

function makeViolations(partial: Partial<LastViolations> = {}): LastViolations {
  return {
    violations: [],
    bySeverity: { critical: 0, major: 0, minor: 0, unknown: 0 },
    byType: {},
    totalCount: 0,
    capturedAt: null,
    mode: null,
    result: null,
    ...partial,
  };
}

function makeCheckpoint(partial: Partial<Checkpoint> = {}): Checkpoint {
  return {
    completed: [],
    failed: [],
    inProgress: null,
    history: [],
    startedAt: null,
    lastUpdated: null,
    totalCompleted: 0,
    totalFailed: 0,
    ...partial,
  };
}

describe('buildSessionSummary', () => {
  it('handles fully empty sources (fresh project)', () => {
    const sources: RawSources = {
      session: null,
      git: null,
      violations: makeViolations(),
      checkpoint: makeCheckpoint(),
    };
    const s = buildSessionSummary(sources);
    expect(s.sessionStatus).toBe('unknown');
    expect(s.sessionLocked).toBe(false);
    expect(s.blockerCount).toBe(0);
    expect(s.uncommittedChanges).toBe(0);
    expect(s.lastGateResult).toBeNull();
    expect(s.currentTask).toBeNull();
  });

  it('active session with clean git', () => {
    const s = buildSessionSummary({
      session: makeSession({ status: 'active' }),
      git: makeGit({ branch: 'feature/x' }),
      violations: makeViolations(),
      checkpoint: makeCheckpoint(),
    });
    expect(s.sessionStatus).toBe('active');
    expect(s.gitBranch).toBe('feature/x');
    expect(s.uncommittedChanges).toBe(0);
  });

  it('blocked session propagates blocker/question counts', () => {
    const s = buildSessionSummary({
      session: makeSession({
        status: 'blocked',
        blockers: ['API key missing', 'schema mismatch'],
        openQuestions: ['Which payment lib?'],
      }),
      git: makeGit(),
      violations: makeViolations(),
      checkpoint: makeCheckpoint(),
    });
    expect(s.sessionStatus).toBe('blocked');
    expect(s.blockerCount).toBe(2);
    expect(s.openQuestionCount).toBe(1);
  });

  it('dirty git surfaces uncommitted count + ahead/behind', () => {
    const s = buildSessionSummary({
      session: null,
      git: makeGit({ uncommitted: 5, ahead: 2, behind: 1 }),
      violations: makeViolations(),
      checkpoint: makeCheckpoint(),
    });
    expect(s.uncommittedChanges).toBe(5);
    expect(s.ahead).toBe(2);
    expect(s.behind).toBe(1);
  });

  it('failed gate run surfaces result + count + timestamp', () => {
    const s = buildSessionSummary({
      session: null,
      git: null,
      violations: makeViolations({
        result: 'FAIL',
        totalCount: 12,
        capturedAt: '2026-04-14T10:00:00Z',
      }),
      checkpoint: makeCheckpoint(),
    });
    expect(s.lastGateResult).toBe('FAIL');
    expect(s.lastGateCount).toBe(12);
    expect(s.lastGateAt).toBe('2026-04-14T10:00:00Z');
  });

  it('checkpoint inProgress propagates as currentTask', () => {
    const s = buildSessionSummary({
      session: null,
      git: null,
      violations: makeViolations(),
      checkpoint: makeCheckpoint({
        inProgress: 'T1.2.3',
        totalFailed: 2,
      }),
    });
    expect(s.currentTask).toBe('T1.2.3');
    expect(s.failedTaskCount).toBe(2);
  });

  it('session locked flag propagates', () => {
    const locked: SessionState = {
      ...makeSession(),
      sessionLock: { active: true, sessionId: 'abc', startedAt: '2026-04-14T10:00:00Z' },
    };
    const s = buildSessionSummary({
      session: locked,
      git: null,
      violations: makeViolations(),
      checkpoint: makeCheckpoint(),
    });
    expect(s.sessionLocked).toBe(true);
  });
});
