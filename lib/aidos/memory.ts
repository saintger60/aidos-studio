import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

/**
 * Memory schema — matches ~/devos/core/memory/memory-engine.mjs
 *
 * .aidos/memory/
 *   index.json          ← catalog (decisions[], patterns[])
 *   decisions/*.md      ← ADR markdown files with frontmatter
 *   patterns/*.md       ← reusable pattern notes
 */

export interface MemoryDecision {
  id: string;
  title: string;
  filename: string;
  date: string;
  keywords: string[];
  body?: string; // lazily loaded when reading the markdown file
  rationale?: string;
}

export interface MemoryPattern {
  title: string;
  filename: string;
  keywords: string[];
  lastUpdated: string;
}

export interface MemoryIndex {
  decisions: MemoryDecision[];
  patterns: MemoryPattern[];
  lastUpdated: string | null;
  totalDecisions: number;
  totalPatterns: number;
}

const EMPTY: MemoryIndex = {
  decisions: [],
  patterns: [],
  lastUpdated: null,
  totalDecisions: 0,
  totalPatterns: 0,
};

export function loadMemoryIndex(cwd: string = getProjectCwd()): MemoryIndex {
  const path = join(cwd, '.aidos', 'memory', 'index.json');
  if (!existsSync(path)) return { ...EMPTY, decisions: [], patterns: [] };

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return { ...EMPTY, decisions: [], patterns: [] };
  }
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY, decisions: [], patterns: [] };
  }

  const obj = raw as Record<string, unknown>;
  const decisions = parseDecisions(obj.decisions);
  const patterns = parsePatterns(obj.patterns);

  return {
    decisions,
    patterns,
    lastUpdated: typeof obj.lastUpdated === 'string' ? obj.lastUpdated : null,
    totalDecisions: decisions.length,
    totalPatterns: patterns.length,
  };
}

function parseDecisions(raw: unknown): MemoryDecision[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((d): d is Record<string, unknown> => !!d && typeof d === 'object')
    .map((d) => ({
      id: typeof d.id === 'string' ? d.id : '',
      title: typeof d.title === 'string' ? d.title : '',
      filename: typeof d.filename === 'string' ? d.filename : '',
      date: typeof d.date === 'string' ? d.date : '',
      keywords: Array.isArray(d.keywords)
        ? d.keywords.filter((k): k is string => typeof k === 'string')
        : [],
    }))
    .filter((d) => d.id);
}

function parsePatterns(raw: unknown): MemoryPattern[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object')
    .map((p) => ({
      title: typeof p.title === 'string' ? p.title : '',
      filename: typeof p.filename === 'string' ? p.filename : '',
      keywords: Array.isArray(p.keywords)
        ? p.keywords.filter((k): k is string => typeof k === 'string')
        : [],
      lastUpdated: typeof p.lastUpdated === 'string' ? p.lastUpdated : '',
    }))
    .filter((p) => p.filename);
}

/**
 * Read a decision's markdown file and extract the body (+ optional rationale
 * frontmatter field). Falls back to empty strings if the file is missing.
 */
export function loadDecisionBody(
  decision: MemoryDecision,
  cwd: string = getProjectCwd()
): { body: string; rationale?: string } {
  const path = join(cwd, '.aidos', 'memory', 'decisions', decision.filename);
  if (!existsSync(path)) return { body: '' };
  let content: string;
  try {
    content = readFileSync(path, 'utf-8');
  } catch {
    return { body: '' };
  }

  // Optional YAML frontmatter at the top: strip and capture `rationale:` line
  let body = content;
  let rationale: string | undefined;
  const fmMatch = content.match(/^---\n([\s\S]*?)\n---\n?/);
  if (fmMatch) {
    const fm = fmMatch[1];
    const rationaleMatch = fm.match(/^rationale:\s*(.*)$/m);
    if (rationaleMatch) rationale = rationaleMatch[1].trim().replace(/^['"]|['"]$/g, '');
    body = content.slice(fmMatch[0].length);
  }

  return { body: body.trim(), rationale };
}

/**
 * Discover decisions directly from disk when index.json is missing.
 * Useful for projects that have ADR files but haven't run memory:index.
 */
export function scanDecisionsFromDisk(cwd: string = getProjectCwd()): MemoryDecision[] {
  const dir = join(cwd, '.aidos', 'memory', 'decisions');
  if (!existsSync(dir)) return [];
  let files: string[];
  try {
    files = readdirSync(dir).filter((f) => f.endsWith('.md'));
  } catch {
    return [];
  }
  return files
    .map((filename): MemoryDecision | null => {
      const match = filename.match(/^(ADR-\d+)-(.+)\.md$/);
      if (!match) return null;
      const [, id, slug] = match;
      const title = slug.replace(/-/g, ' ');
      let date = '';
      try {
        date = statSync(join(dir, filename)).mtime.toISOString().slice(0, 10);
      } catch {
        // ignore
      }
      return { id, title, filename, date, keywords: [] };
    })
    .filter((d): d is MemoryDecision => d !== null)
    .sort((a, b) => a.id.localeCompare(b.id));
}
