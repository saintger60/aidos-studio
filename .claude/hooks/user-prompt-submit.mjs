#!/usr/bin/env node
/**
 * AIDeveloperOS UserPromptSubmit hook
 *
 * Triggered on EVERY user message in Claude Code. Purpose:
 *   1. Route the user's task through cli/router.mjs (zero LLM tokens)
 *   2. Inject top-K relevant protocol references as additional context
 *
 * Output goes to Claude's additional context so it sees:
 *   "For this task, relevant protocols are: X, Y, Z"
 *
 * If the task is trivial (greeting, question, meta) the router returns
 * zero matches and the hook injects nothing — stays invisible.
 *
 * Claude Code piping contract:
 *   - stdin: JSON with { prompt: "user message", ... }
 *   - stdout: any text output is appended to Claude's context as a
 *     system-note. Keep it SHORT (under 200 tokens).
 */

import { spawnSync } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync, readFileSync } from 'fs';
import { homedir } from 'os';

const __dirname = dirname(fileURLToPath(import.meta.url));

// DEVOS_ROOT discovery: env var first, then common install locations,
// then fallback to relative-from-hook (fresh-scaffold layout).
function findDevosRoot() {
  if (process.env.DEVOS_ROOT && existsSync(join(process.env.DEVOS_ROOT, 'cli', 'router.mjs'))) {
    return process.env.DEVOS_ROOT;
  }
  const candidates = [
    join(homedir(), 'devos'),
    join(homedir(), '.devos'),
    join(homedir(), 'Documents', 'devos'),
    join(__dirname, '..', '..', '..'),
  ];
  for (const c of candidates) {
    if (existsSync(join(c, 'cli', 'router.mjs'))) return c;
  }
  return null;
}

const DEVOS_ROOT = findDevosRoot();
const ROUTER = DEVOS_ROOT ? join(DEVOS_ROOT, 'cli', 'router.mjs') : null;

function readStdin() {
  try {
    if (process.stdin.isTTY) return '';
    return readFileSync(0, 'utf-8');
  } catch {
    return '';
  }
}

function main() {
  // Fast path: router not installed → silent no-op
  if (!ROUTER || !existsSync(ROUTER)) return;

  // Parse Claude Code input (JSON on stdin)
  let prompt = '';
  try {
    const raw = readStdin();
    if (raw) {
      const parsed = JSON.parse(raw);
      prompt = parsed.prompt ?? parsed.message ?? parsed.text ?? '';
    }
  } catch {
    // If stdin isn't JSON, treat whole thing as the prompt
    prompt = readStdin();
  }

  if (!prompt || prompt.length < 8) return;

  // Call router
  const result = spawnSync('node', [ROUTER, '--task', prompt, '--k=5', '--json'], {
    encoding: 'utf-8',
    timeout: 3000,
  });

  if (result.status !== 0 || !result.stdout) return;

  let parsed;
  try {
    parsed = JSON.parse(result.stdout);
  } catch {
    return;
  }

  if (!parsed.matches || parsed.matches.length === 0) return;

  // Emit compact context injection
  console.log('\n<devos-router>');
  console.log('For this task, the following AIDeveloperOS protocols are most relevant.');
  console.log('Read the ones you need via the Skill tool or by opening the file:');
  console.log('');
  for (const m of parsed.matches) {
    const domains = m.domains && m.domains.length ? ` (${m.domains.join(', ')})` : '';
    console.log(`  - ${m.id}${domains}  @ .devos/${m.id}.md`);
  }
  console.log('');
  console.log('Router decision is deterministic. Do NOT read other protocols');
  console.log('unless you hit a pattern not covered by these. Save tokens.');
  console.log('</devos-router>');
}

main();
