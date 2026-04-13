#!/usr/bin/env node
/**
 * AIDeveloperOS PostToolUse hook
 *
 * Triggered after Write or Edit tools in Claude Code. Runs the gate in
 * silent mode; only emits output if violations are found, so the normal
 * happy path is invisible (AI doesn't waste tokens reading PASS output).
 *
 * Claude Code piping contract:
 *   - stdin: JSON with { tool: "Write", file_path: "..." } etc.
 *   - stdout: any output is appended to Claude's context as system note
 *
 * Exit codes:
 *   0 = PASS or skipped → silent
 *   2 = FAIL → output contains violation summary so Claude sees it
 *
 * Fallback: if validate.ts is not available (e.g. running inside AIDeveloperOS
 * source tree), the hook silently skips.
 */

import { spawnSync } from 'child_process';
import { existsSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { homedir } from 'os';

const __dirname = dirname(fileURLToPath(import.meta.url));

function findDevosRoot() {
  if (process.env.DEVOS_ROOT && existsSync(join(process.env.DEVOS_ROOT, 'core', 'governance', 'validate.ts'))) {
    return process.env.DEVOS_ROOT;
  }
  const candidates = [
    join(homedir(), 'devos'),
    join(homedir(), '.devos'),
    join(homedir(), 'Documents', 'devos'),
    join(__dirname, '..', '..', '..'),
  ];
  for (const c of candidates) {
    if (existsSync(join(c, 'core', 'governance', 'validate.ts'))) return c;
  }
  return null;
}

const DEVOS_ROOT = findDevosRoot();
const VALIDATE = DEVOS_ROOT ? join(DEVOS_ROOT, 'core', 'governance', 'validate.ts') : null;

function readStdinJson() {
  try {
    if (process.stdin.isTTY) return null;
    const raw = readFileSync(0, 'utf-8');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function main() {
  if (!VALIDATE || !existsSync(VALIDATE)) return;

  // Optional: only run on Write / Edit / MultiEdit tools (skip Read, Bash, etc.)
  const input = readStdinJson();
  if (input?.tool && !/^(Write|Edit|MultiEdit)$/.test(input.tool)) return;

  // Run the gate silently; suppress stdout unless FAIL
  const result = spawnSync('npx', ['tsx', VALIDATE], {
    cwd: process.cwd(),
    encoding: 'utf-8',
    timeout: 30000,
  });

  // PASS → stay silent
  if (result.status === 0) return;

  // FAIL → emit a COMPACT violation summary (not the full gate log)
  const out = (result.stdout || '') + (result.stderr || '');

  // Extract "GOVERNANCE: FAIL (N violations)" + per-type summary
  const failLine = out.match(/GOVERNANCE: FAIL \(\d+ violations\)/);
  if (!failLine) return;

  const typeBlocks = [];
  const lines = out.split('\n');
  let capturing = false;
  for (const line of lines) {
    if (/GOVERNANCE: FAIL/.test(line)) capturing = true;
    if (capturing && line.trim().length > 0) {
      typeBlocks.push(line);
      if (typeBlocks.length > 30) break;
    }
  }

  console.log('\n<devos-gate-fail>');
  console.log('Gate caught violations AFTER your last edit. Fix before next action:');
  console.log('');
  console.log(typeBlocks.join('\n'));
  console.log('</devos-gate-fail>');

  // Claude Code treats non-zero exit as hook error — use 0 so prompt
  // continues but context shows the violation. Let AI decide to fix.
  process.exit(0);
}

main();
