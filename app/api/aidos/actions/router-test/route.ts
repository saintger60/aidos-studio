import { NextRequest, NextResponse } from 'next/server';
import { spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';
import { findAidosRoot } from '@/lib/aidos/find-aidos-root';
import { getProjectCwd } from '@/lib/aidos/cwd';

/**
 * POST /api/aidos/actions/router-test
 *
 * Body: { task: string, k?: number }
 *
 * Spawns ~/devos/cli/router.mjs with --json and the given task string.
 * Returns the parsed top-K match list so the Protocols tab can preview
 * what the router would inject for that prompt — useful for debugging
 * "why did / didn't protocol X match?".
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TIMEOUT_MS = 10_000;

interface RouterMatch {
  id: string;
  score: number;
  domains: string[];
  taskTypes: string[];
  reason?: string;
}

interface RouterOutput {
  task: string;
  tokens: string[];
  expanded: string[];
  matches: RouterMatch[];
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const task = typeof body?.task === 'string' ? body.task.trim() : '';
  const kRaw = body?.k;
  const k = Number.isInteger(kRaw) && kRaw >= 1 && kRaw <= 20 ? kRaw : 5;

  if (!task || task.length < 4) {
    return NextResponse.json(
      { ok: false, error: 'task must be at least 4 characters' },
      { status: 400 }
    );
  }
  if (task.length > 500) {
    return NextResponse.json(
      { ok: false, error: 'task too long (max 500 chars)' },
      { status: 400 }
    );
  }

  const aidosRoot = findAidosRoot();
  if (!aidosRoot) {
    return NextResponse.json(
      { ok: false, error: 'AIDOS install not found' },
      { status: 500 }
    );
  }

  const routerPath = join(aidosRoot, 'cli', 'router.mjs');
  if (!existsSync(routerPath)) {
    return NextResponse.json(
      { ok: false, error: `router.mjs not found at ${routerPath}` },
      { status: 500 }
    );
  }

  const result = spawnSync('node', [routerPath, '--task', task, `--k=${k}`, '--json'], {
    cwd: getProjectCwd(),
    encoding: 'utf-8',
    timeout: TIMEOUT_MS,
    env: { ...process.env, AIDOS_ROOT: aidosRoot },
  });

  if (result.status !== 0) {
    return NextResponse.json(
      {
        ok: false,
        error: `router exited ${result.status}`,
        stderr: (result.stderr || '').slice(-500),
      },
      { status: 500 }
    );
  }

  let parsed: RouterOutput;
  try {
    parsed = JSON.parse(result.stdout || '{}');
  } catch {
    return NextResponse.json(
      { ok: false, error: 'could not parse router output' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    task: parsed.task ?? task,
    tokens: Array.isArray(parsed.tokens) ? parsed.tokens : [],
    expanded: Array.isArray(parsed.expanded) ? parsed.expanded : [],
    matches: Array.isArray(parsed.matches) ? parsed.matches : [],
  });
}
