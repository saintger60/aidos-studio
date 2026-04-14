import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

export type SessionStatus = 'initialized' | 'active' | 'paused' | 'blocked';

export interface SessionState {
  lastSession: {
    timestamp: string;
    status: SessionStatus;
    lastTaskCompleted: string | null;
    lastTaskAttempted: string | null;
    blockers: string[];
    openQuestions: string[];
    workingSummary: string;
    uncommittedChanges: boolean;
  };
  sessionLock: {
    active: boolean;
    sessionId: string | null;
    startedAt: string | null;
  };
}

export function loadSessionState(cwd: string = getProjectCwd()): SessionState | null {
  const path = join(cwd, '.aidos', 'session-state.json');
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return null;
  }
}
