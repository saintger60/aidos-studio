import { existsSync, readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import type { ProtocolIndex, ProtocolMeta } from './protocols-shared';
import { getProjectCwd } from './cwd';

// Server-side protocol loader. Pure types + filter helpers live in
// protocols-shared.ts and are safe to import from client components.
//
// Frontmatter format (matching files under ~/devos/core):
//   ---
//   id: some-id
//   title: Display Title
//   triggers: [keyword1, keyword2, ...]
//   domains: [domain1, domain2, ...]
//   taskTypes: [discovery, feature, ...]
//   weight: 9
//   ---

export type { ProtocolIndex, ProtocolMeta };
export { filterProtocols } from './protocols-shared';
export type { ProtocolFilters } from './protocols-shared';

const EMPTY: ProtocolIndex = {
  protocols: [],
  totalCount: 0,
  domains: [],
  taskTypes: [],
};

export function loadProtocolIndex(cwd: string = getProjectCwd()): ProtocolIndex {
  const dir = join(cwd, '.aidos');
  if (!existsSync(dir)) return { ...EMPTY, protocols: [], domains: [], taskTypes: [] };

  let files: string[];
  try {
    files = readdirSync(dir).filter((f) => f.endsWith('.md'));
  } catch {
    return { ...EMPTY, protocols: [], domains: [], taskTypes: [] };
  }

  const protocols: ProtocolMeta[] = [];
  const domainSet = new Set<string>();
  const taskTypeSet = new Set<string>();

  for (const filename of files) {
    const meta = parseProtocolFile(join(dir, filename), filename);
    if (!meta) continue;
    protocols.push(meta);
    for (const d of meta.domains) domainSet.add(d);
    for (const t of meta.taskTypes) taskTypeSet.add(t);
  }

  protocols.sort((a, b) => {
    if (a.weight !== b.weight) return b.weight - a.weight;
    return a.title.localeCompare(b.title);
  });

  return {
    protocols,
    totalCount: protocols.length,
    domains: Array.from(domainSet).sort(),
    taskTypes: Array.from(taskTypeSet).sort(),
  };
}

function parseProtocolFile(fullPath: string, filename: string): ProtocolMeta | null {
  let content: string;
  try {
    content = readFileSync(fullPath, 'utf-8');
  } catch {
    return null;
  }

  const fmMatch = content.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!fmMatch) {
    // File exists but has no frontmatter — still surface it with defaults
    return {
      id: filename.replace(/\.md$/, ''),
      title: filename.replace(/\.md$/, '').replace(/-/g, ' '),
      filename,
      triggers: [],
      domains: [],
      taskTypes: [],
      weight: 0,
      hasFrontmatter: false,
    };
  }

  const fm = fmMatch[1];
  const id = matchField(fm, 'id') ?? filename.replace(/\.md$/, '');
  const title = matchField(fm, 'title') ?? id.replace(/-/g, ' ');
  const triggers = matchListField(fm, 'triggers');
  const domains = matchListField(fm, 'domains');
  const taskTypes = matchListField(fm, 'taskTypes');
  const weightStr = matchField(fm, 'weight');
  const weight = weightStr ? parseInt(weightStr, 10) || 0 : 0;

  return {
    id,
    title,
    filename,
    triggers,
    domains,
    taskTypes,
    weight,
    hasFrontmatter: true,
  };
}

function matchField(fm: string, key: string): string | null {
  const re = new RegExp(`^${key}:\\s*(.*)$`, 'm');
  const m = fm.match(re);
  if (!m) return null;
  return m[1].trim().replace(/^['"]|['"]$/g, '');
}

function matchListField(fm: string, key: string): string[] {
  const re = new RegExp(`^${key}:\\s*\\[([^\\]]*)\\]`, 'm');
  const m = fm.match(re);
  if (!m) return [];
  return m[1]
    .split(',')
    .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
    .filter((s) => s.length > 0);
}

/**
 * Read a single protocol file body (no frontmatter). Used by the detail
 * view when the user clicks on a row.
 */
export function readProtocolBody(
  filename: string,
  cwd: string = getProjectCwd()
): string | null {
  const path = join(cwd, '.aidos', filename);
  if (!existsSync(path)) return null;
  try {
    const content = readFileSync(path, 'utf-8');
    const fmMatch = content.match(/^---\n[\s\S]*?\n---\n?/);
    return fmMatch ? content.slice(fmMatch[0].length).trim() : content.trim();
  } catch {
    return null;
  }
}

// filterProtocols + ProtocolFilters are re-exported from protocols-shared above
