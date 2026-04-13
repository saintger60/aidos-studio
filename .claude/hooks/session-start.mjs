#!/usr/bin/env node
/**
 * AIDeveloperOS SessionStart hook
 *
 * Triggered when Claude Code opens a session in a AIDeveloperOS project.
 * Reads session-state.json and emits a compact briefing so the AI
 * doesn't need to manually read half a dozen files on every startup.
 *
 * Output (going into Claude's context):
 *   - status summary (initialized / active / paused / blocked)
 *   - last task completed / attempted
 *   - blockers / open questions
 *   - uncommitted changes warning
 *
 * If no session-state.json exists (not a AIDeveloperOS project), silent no-op.
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { spawnSync } from 'child_process';

const STATE_PATH = join(process.cwd(), '.devos', 'session-state.json');

function gitHasUncommitted() {
  const r = spawnSync('git', ['status', '--porcelain'], {
    cwd: process.cwd(),
    encoding: 'utf-8',
    timeout: 2000,
  });
  if (r.status !== 0) return false;
  return (r.stdout || '').trim().length > 0;
}

function main() {
  if (!existsSync(STATE_PATH)) return;

  let state;
  try {
    state = JSON.parse(readFileSync(STATE_PATH, 'utf-8'));
  } catch {
    return;
  }

  const ls = state.lastSession ?? {};
  const lines = [];
  lines.push('<devos-session-briefing>');
  lines.push(`Status: ${ls.status ?? 'unknown'}`);

  if (ls.workingSummary) {
    lines.push(`Summary: ${ls.workingSummary}`);
  }
  if (ls.lastTaskCompleted) {
    lines.push(`Last completed task: ${ls.lastTaskCompleted}`);
  }
  if (ls.lastTaskAttempted) {
    lines.push(`Last attempted task: ${ls.lastTaskAttempted}`);
  }
  if (Array.isArray(ls.blockers) && ls.blockers.length > 0) {
    lines.push(`Blockers: ${ls.blockers.join('; ')}`);
  }
  if (Array.isArray(ls.openQuestions) && ls.openQuestions.length > 0) {
    lines.push(`Open questions: ${ls.openQuestions.slice(0, 3).join('; ')}`);
  }

  const uncommitted = gitHasUncommitted();
  if (uncommitted || ls.uncommittedChanges) {
    lines.push('⚠ Uncommitted changes present — resolve before starting new task.');
  }

  lines.push('');
  lines.push('Router will select protocols automatically when you describe a task.');
  lines.push('Do not pre-load protocols. Wait for the router.');
  lines.push('</devos-session-briefing>');

  console.log(lines.join('\n'));
}

main();
