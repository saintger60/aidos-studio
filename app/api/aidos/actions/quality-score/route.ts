import { NextRequest, NextResponse } from 'next/server';
import { spawnSync } from 'child_process';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { findAidosRoot } from '@/lib/aidos/find-aidos-root';
import { getProjectCwd } from '@/lib/aidos/cwd';

/**
 * POST /api/aidos/actions/quality-score
 *
 * Spawns ~/devos/core/quality/quality-score.mjs with --json in the current
 * project directory, parses the JSON result, and writes it to
 * .aidos/last-quality-score.json so the Overview tab can render a gauge
 * from server-side state without re-running the subprocess on every load.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TIMEOUT_MS = 60_000;

interface QualityRawCategory {
  checks?: Array<{ name: string; pass: boolean }>;
  score?: number;
  max?: number;
}

export async function POST(_req: NextRequest) {
  const aidosRoot = findAidosRoot();
  if (!aidosRoot) {
    return NextResponse.json(
      { ok: false, error: 'AIDOS install not found' },
      { status: 500 }
    );
  }

  const script = join(aidosRoot, 'core', 'quality', 'quality-score.mjs');
  if (!existsSync(script)) {
    return NextResponse.json(
      { ok: false, error: `quality-score.mjs not found at ${script}` },
      { status: 500 }
    );
  }

  const cwd = getProjectCwd();
  const result = spawnSync('node', [script, '--json'], {
    cwd,
    encoding: 'utf-8',
    timeout: TIMEOUT_MS,
  });

  // quality-score exits 0 normally, 1 only when --min is set and failed.
  // We never pass --min, so any non-zero here is a real error.
  if (result.status !== 0) {
    return NextResponse.json(
      {
        ok: false,
        error: `quality-score exited ${result.status}`,
        stderr: (result.stderr || '').slice(-500),
      },
      { status: 500 }
    );
  }

  // The script prints JSON as the final block. Strip ANSI + find the last
  // well-formed JSON object in stdout.
  // eslint-disable-next-line no-control-regex
  const ansi = /\u001b\[[0-9;]*m/g;
  const clean = (result.stdout || '').replace(ansi, '').trim();

  let parsed: { score?: number; categories?: Record<string, QualityRawCategory> } | null = null;
  try {
    parsed = JSON.parse(clean);
  } catch {
    // Sometimes quality-score prints both the fancy output and JSON — grab
    // the JSON block by finding the first '{'.
    const firstBrace = clean.indexOf('{');
    if (firstBrace >= 0) {
      try {
        parsed = JSON.parse(clean.slice(firstBrace));
      } catch {
        // fall through
      }
    }
  }

  if (!parsed || typeof parsed.score !== 'number') {
    return NextResponse.json(
      { ok: false, error: 'could not parse quality-score output', raw: clean.slice(-500) },
      { status: 500 }
    );
  }

  const payload = {
    capturedAt: new Date().toISOString(),
    score: parsed.score,
    categories: normalizeCategories(parsed.categories),
  };

  const aidosDir = join(cwd, '.aidos');
  if (!existsSync(aidosDir)) mkdirSync(aidosDir, { recursive: true });
  writeFileSync(
    join(aidosDir, 'last-quality-score.json'),
    JSON.stringify(payload, null, 2) + '\n'
  );

  return NextResponse.json({ ok: true, ...payload });
}

function normalizeCategories(
  raw: Record<string, QualityRawCategory> | undefined
): Array<{ name: string; score: number; max: number; pct: number; checks: Array<{ name: string; pass: boolean }> }> {
  if (!raw) return [];
  return Object.entries(raw).map(([name, cat]) => {
    const score = typeof cat.score === 'number' ? cat.score : 0;
    const max = typeof cat.max === 'number' && cat.max > 0 ? cat.max : 1;
    return {
      name,
      score,
      max,
      pct: Math.round((score / max) * 100),
      checks: Array.isArray(cat.checks) ? cat.checks : [],
    };
  });
}
