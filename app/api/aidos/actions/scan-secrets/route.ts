import { NextRequest, NextResponse } from 'next/server';
import { spawnSync } from 'child_process';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { findAidosRoot } from '@/lib/aidos/find-aidos-root';
import { getProjectCwd } from '@/lib/aidos/cwd';

/**
 * POST /api/aidos/actions/scan-secrets
 *
 * Runs ~/devos/core/security/secret-scanner.mjs in the current project.
 * The scanner prints one line per suspected secret. Exit 0 = clean,
 * non-zero = findings. We return { ok, findings: [], exitCode }.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TIMEOUT_MS = 30_000;

export async function POST(_req: NextRequest) {
  const aidosRoot = findAidosRoot();
  if (!aidosRoot) {
    return NextResponse.json(
      { ok: false, error: 'AIDOS install not found' },
      { status: 500 }
    );
  }

  const scannerPath = join(aidosRoot, 'core', 'security', 'secret-scanner.mjs');
  if (!existsSync(scannerPath)) {
    return NextResponse.json(
      { ok: false, error: `secret-scanner.mjs not found at ${scannerPath}` },
      { status: 500 }
    );
  }

  const result = spawnSync('node', [scannerPath], {
    cwd: getProjectCwd(),
    encoding: 'utf-8',
    timeout: TIMEOUT_MS,
  });

  // Strip ANSI codes and split into findings (heuristic: non-empty lines
  // that reference a file path + "match" or "leaked" or similar).
  // eslint-disable-next-line no-control-regex
  const ansi = /\u001b\[[0-9;]*m/g;
  const combined = ((result.stdout || '') + (result.stderr || '')).replace(ansi, '');
  const lines = combined
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const findings = lines.filter(
    (l) => /[a-z_0-9./-]+\.(ts|tsx|js|jsx|mjs|py|go|rs|env)/.test(l) || /leaked|secret|token|match/i.test(l)
  );

  // Persist the result so the Governance panel can render it on the next
  // server render. Storing in .aidos/last-secret-scan.json keeps the same
  // shape as last-violations.json / last-quality-score.json.
  const cwd = getProjectCwd();
  const aidosDir = join(cwd, '.aidos');
  if (!existsSync(aidosDir)) mkdirSync(aidosDir, { recursive: true });

  const payload = {
    capturedAt: new Date().toISOString(),
    exitCode: result.status,
    clean: result.status === 0 && findings.length === 0,
    findings,
  };
  writeFileSync(join(aidosDir, 'last-secret-scan.json'), JSON.stringify(payload, null, 2) + '\n');

  return NextResponse.json({ ok: true, ...payload });
}
