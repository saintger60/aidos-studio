import { NextRequest, NextResponse } from 'next/server';
import { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from '@/lib/aidos/cwd';

/**
 * POST /api/aidos/actions/save-decision
 *
 * Body: { decision: string, rationale: string, alternatives?: string[] }
 *
 * Writes an ADR to `.aidos/memory/decisions/ADR-NNN-slug.md` with YAML
 * frontmatter and updates `.aidos/memory/index.json`. The next ADR number
 * is derived from existing files so it auto-increments without collisions.
 *
 * Returns the new decision id + filename.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface SaveDecisionBody {
  decision: unknown;
  rationale: unknown;
  alternatives?: unknown;
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as SaveDecisionBody | null;
  if (!body) {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const decision = typeof body.decision === 'string' ? body.decision.trim() : '';
  const rationale = typeof body.rationale === 'string' ? body.rationale.trim() : '';
  const alternatives = Array.isArray(body.alternatives)
    ? body.alternatives.filter((a): a is string => typeof a === 'string' && a.trim().length > 0)
    : [];

  if (!decision || !rationale) {
    return NextResponse.json(
      { ok: false, error: 'decision and rationale are required' },
      { status: 400 }
    );
  }
  if (decision.length > 240) {
    return NextResponse.json(
      { ok: false, error: 'decision too long (max 240 chars)' },
      { status: 400 }
    );
  }
  if (rationale.length > 4000) {
    return NextResponse.json(
      { ok: false, error: 'rationale too long (max 4000 chars)' },
      { status: 400 }
    );
  }

  const cwd = getProjectCwd();
  const decisionsDir = join(cwd, '.aidos', 'memory', 'decisions');
  mkdirSync(decisionsDir, { recursive: true });

  const nextId = computeNextId(decisionsDir);
  const slug = slugify(decision).slice(0, 48) || 'decision';
  const filename = `${nextId}-${slug}.md`;
  const fullPath = join(decisionsDir, filename);
  const date = new Date().toISOString().slice(0, 10);

  const frontmatter = [
    '---',
    `id: ${nextId}`,
    `title: "${decision.replace(/"/g, '\\"')}"`,
    `date: ${date}`,
    `rationale: "${rationale.slice(0, 200).replace(/"/g, '\\"').replace(/\n/g, ' ')}"`,
    '---',
  ].join('\n');

  const alternativesSection =
    alternatives.length > 0
      ? '\n## Alternatives\n\n' + alternatives.map((a) => `- ${a}`).join('\n') + '\n'
      : '';

  const content = `${frontmatter}\n\n# ${decision}\n\n## Rationale\n\n${rationale}\n${alternativesSection}`;
  writeFileSync(fullPath, content);

  // Update index.json
  const indexPath = join(cwd, '.aidos', 'memory', 'index.json');
  const index = readIndex(indexPath);
  const newEntry = {
    id: nextId,
    title: decision,
    filename,
    date,
    keywords: extractKeywords(decision, rationale),
  };
  index.decisions = [
    newEntry,
    ...index.decisions.filter((d: { id: string }) => d.id !== nextId),
  ];
  index.lastUpdated = new Date().toISOString();
  writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n');

  return NextResponse.json({ ok: true, id: nextId, filename });
}

function computeNextId(decisionsDir: string): string {
  if (!existsSync(decisionsDir)) return 'ADR-001';
  let max = 0;
  try {
    for (const f of readdirSync(decisionsDir)) {
      const match = f.match(/^ADR-(\d+)/);
      if (match) {
        const n = parseInt(match[1], 10);
        if (n > max) max = n;
      }
    }
  } catch {
    // ignore, fall back to ADR-001
  }
  return `ADR-${String(max + 1).padStart(3, '0')}`;
}

function readIndex(path: string): { decisions: unknown[]; patterns: unknown[]; lastUpdated: string | null } {
  if (!existsSync(path)) return { decisions: [], patterns: [], lastUpdated: null };
  try {
    const raw = JSON.parse(readFileSync(path, 'utf-8'));
    return {
      decisions: Array.isArray(raw.decisions) ? raw.decisions : [],
      patterns: Array.isArray(raw.patterns) ? raw.patterns : [],
      lastUpdated: typeof raw.lastUpdated === 'string' ? raw.lastUpdated : null,
    };
  } catch {
    return { decisions: [], patterns: [], lastUpdated: null };
  }
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function extractKeywords(decision: string, rationale: string): string[] {
  const combined = `${decision} ${rationale}`.toLowerCase();
  const words = combined.match(/[a-z0-9]{4,}/g) ?? [];
  const unique = Array.from(new Set(words));
  return unique.slice(0, 8);
}
