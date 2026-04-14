import { NextRequest, NextResponse } from 'next/server';
import { spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';
import { findAidosRoot } from '@/lib/aidos/find-aidos-root';
import { getProjectCwd } from '@/lib/aidos/cwd';

/**
 * POST /api/aidos/actions/run-doctor
 *
 * Spawns `node <aidos_root>/cli/doctor.mjs` in the current project.
 * Parses stdout into a structured checks list (ok/warn/fail + detail).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DOCTOR_TIMEOUT_MS = 30_000;

interface DoctorCheck {
  name: string;
  status: 'ok' | 'warn' | 'fail';
  detail?: string;
}

export async function POST(_req: NextRequest) {
  const aidosRoot = findAidosRoot();
  if (!aidosRoot) {
    return NextResponse.json(
      { ok: false, error: 'AIDOS install not found' },
      { status: 500 }
    );
  }

  const doctorPath = join(aidosRoot, 'cli', 'doctor.mjs');
  if (!existsSync(doctorPath)) {
    return NextResponse.json(
      { ok: false, error: `doctor.mjs not found at ${doctorPath}` },
      { status: 500 }
    );
  }

  const result = spawnSync('node', [doctorPath], {
    cwd: getProjectCwd(),
    encoding: 'utf-8',
    timeout: DOCTOR_TIMEOUT_MS,
    env: { ...process.env, AIDOS_ROOT: aidosRoot },
  });

  const combined = (result.stdout || '') + (result.stderr || '');
  const checks = parseDoctorOutput(combined);

  // Strip ANSI color codes if any leaked through
  return NextResponse.json({
    ok: true,
    checks,
    exitCode: result.status,
  });
}

/**
 * doctor.mjs prints one line per check with a leading glyph:
 *   "  ✓ Some check"             → ok
 *   "  ⚠ Something is off"        → warn
 *   "  ✗ Something is broken"     → fail
 *
 * Optional detail after a comma or dash. We strip ANSI codes first.
 */
function parseDoctorOutput(stdout: string): DoctorCheck[] {
  // eslint-disable-next-line no-control-regex
  const ansi = /\u001b\[[0-9;]*m/g;
  const clean = stdout.replace(ansi, '');
  const checks: DoctorCheck[] = [];
  for (const line of clean.split('\n')) {
    const match = line.match(/^\s*([✓⚠✗])\s+(.*)$/);
    if (!match) continue;
    const [, glyph, rest] = match;
    const status: DoctorCheck['status'] =
      glyph === '✓' ? 'ok' : glyph === '⚠' ? 'warn' : 'fail';
    // Some doctor lines use ", " as a detail separator; others put detail in parens
    const dashSplit = rest.split(/\s+—\s+|,\s+/);
    const name = dashSplit[0].trim();
    const detail = dashSplit.slice(1).join(' ').trim() || undefined;
    checks.push({ name, status, detail });
  }
  return checks;
}
