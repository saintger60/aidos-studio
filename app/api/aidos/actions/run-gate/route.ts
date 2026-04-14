import { NextRequest, NextResponse } from 'next/server';
import { spawnSync } from 'child_process';
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { parseValidateOutput } from '@/lib/aidos/parse-validate-output';
import { findAidosRoot } from '@/lib/aidos/find-aidos-root';
import { getProjectCwd } from '@/lib/aidos/cwd';

/**
 * POST /api/aidos/actions/run-gate
 *
 * Spawns `npx tsx <aidos_root>/core/governance/validate.ts` against the
 * current working directory, parses the output, and writes:
 *
 *   .aidos/last-violations.json  — full structured violation list
 *   .aidos/gate-history.json     — appended run entry (matches schema
 *                                  written by ~/devos/core/reporting/gate-reporter.mjs)
 *
 * Returns a compact JSON summary to the client.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const GATE_TIMEOUT_MS = 120_000;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const mode = typeof body?.mode === 'string' ? body.mode : 'dev';

  const aidosRoot = findAidosRoot();
  if (!aidosRoot) {
    return NextResponse.json(
      { ok: false, error: 'AIDOS install not found (set AIDOS_ROOT env var)' },
      { status: 500 }
    );
  }

  const validatePath = join(aidosRoot, 'core', 'governance', 'validate.ts');
  if (!existsSync(validatePath)) {
    return NextResponse.json(
      { ok: false, error: `validate.ts not found at ${validatePath}` },
      { status: 500 }
    );
  }

  const cwd = getProjectCwd();
  const startedAt = Date.now();

  const result = spawnSync('npx', ['tsx', validatePath], {
    cwd,
    encoding: 'utf-8',
    timeout: GATE_TIMEOUT_MS,
    env: { ...process.env, AIDOS_ROOT: aidosRoot },
  });

  const durationMs = Date.now() - startedAt;
  const combined = (result.stdout || '') + (result.stderr || '');
  const parsed = parseValidateOutput(combined);

  // Ensure .aidos/ exists
  const aidosDir = join(cwd, '.aidos');
  if (!existsSync(aidosDir)) mkdirSync(aidosDir, { recursive: true });

  // Write last-violations.json
  const lastViolationsPath = join(aidosDir, 'last-violations.json');
  const lastViolationsPayload = {
    capturedAt: new Date().toISOString(),
    mode,
    result: parsed.result === 'UNKNOWN' ? 'ERROR' : parsed.result,
    violations: parsed.violations,
  };
  writeFileSync(lastViolationsPath, JSON.stringify(lastViolationsPayload, null, 2) + '\n');

  // Append to gate-history.json
  const historyPath = join(aidosDir, 'gate-history.json');
  let history: { runs: unknown[] } = { runs: [] };
  if (existsSync(historyPath)) {
    try {
      const raw = JSON.parse(readFileSync(historyPath, 'utf-8'));
      if (raw && typeof raw === 'object' && Array.isArray(raw.runs)) {
        history = { runs: raw.runs };
      }
    } catch {
      // ignore — start fresh
    }
  }

  history.runs.push({
    result: parsed.result === 'UNKNOWN' ? 'ERROR' : parsed.result,
    durationMs,
    steps: [
      {
        name: 'validate.ts',
        result: parsed.result === 'PASS' ? 'PASS' : 'FAIL',
        durationMs,
      },
    ],
    timestamp: new Date().toISOString(),
    mode,
  });

  // Keep only last 100 runs to bound file size
  if (history.runs.length > 100) {
    history.runs = history.runs.slice(-100);
  }

  writeFileSync(historyPath, JSON.stringify(history, null, 2) + '\n');

  return NextResponse.json({
    ok: true,
    result: parsed.result === 'UNKNOWN' ? 'ERROR' : parsed.result,
    violationCount: parsed.violationCount,
    durationMs,
    mode,
  });
}
