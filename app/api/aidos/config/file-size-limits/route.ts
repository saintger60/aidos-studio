import { NextRequest, NextResponse } from 'next/server';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from '@/lib/aidos/cwd';

/**
 * PATCH /api/aidos/config/file-size-limits
 *
 * Body: { fileSizeLimits: { ui: 300, domain: 250, ... } }
 *
 * Reads the project's aidos.config.json, deep-merges the supplied
 * fileSizeLimits into the existing object, and writes back. ALL other
 * fields are preserved exactly as they were on disk — we never reformat
 * or strip unknown keys.
 *
 * Validation:
 *   - Each value must be an integer in [50, 2000].
 *   - Keys must be strings (no shape constraint — a project can have
 *     adapter-specific layer names we don't know about).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MIN_LIMIT = 50;
const MAX_LIMIT = 2000;
const CONFIG_PATH = join(getProjectCwd(), 'aidos.config.json');

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const incoming = (body as { fileSizeLimits?: unknown }).fileSizeLimits;
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    return NextResponse.json(
      { ok: false, error: 'fileSizeLimits must be an object' },
      { status: 400 }
    );
  }

  // Validate each entry
  const sanitized: Record<string, number> = {};
  for (const [key, value] of Object.entries(incoming as Record<string, unknown>)) {
    if (typeof key !== 'string' || key.length === 0) {
      return NextResponse.json(
        { ok: false, error: `Invalid layer name: ${key}` },
        { status: 400 }
      );
    }
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      return NextResponse.json(
        { ok: false, error: `Layer "${key}" must be an integer` },
        { status: 400 }
      );
    }
    if (value < MIN_LIMIT || value > MAX_LIMIT) {
      return NextResponse.json(
        {
          ok: false,
          error: `Layer "${key}" must be between ${MIN_LIMIT} and ${MAX_LIMIT}`,
        },
        { status: 400 }
      );
    }
    sanitized[key] = value;
  }

  if (!existsSync(CONFIG_PATH)) {
    return NextResponse.json(
      { ok: false, error: 'aidos.config.json not found in project root' },
      { status: 404 }
    );
  }

  // Read + deep-merge + write back, preserving every other field
  let existing: Record<string, unknown>;
  try {
    existing = JSON.parse(readFileSync(CONFIG_PATH, 'utf-8'));
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: `Failed to parse aidos.config.json: ${
          err instanceof Error ? err.message : 'unknown'
        }`,
      },
      { status: 500 }
    );
  }

  if (!existing || typeof existing !== 'object') {
    return NextResponse.json(
      { ok: false, error: 'aidos.config.json is not a JSON object' },
      { status: 500 }
    );
  }

  const mergedLimits = {
    ...((existing.fileSizeLimits as Record<string, number>) ?? {}),
    ...sanitized,
  };

  const nextConfig = { ...existing, fileSizeLimits: mergedLimits };

  try {
    writeFileSync(CONFIG_PATH, JSON.stringify(nextConfig, null, 2) + '\n');
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: `Failed to write aidos.config.json: ${
          err instanceof Error ? err.message : 'unknown'
        }`,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, fileSizeLimits: mergedLimits });
}
