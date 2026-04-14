import { existsSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

/**
 * Context map schema — matches ~/devos/core/context/context-map-generator.mjs
 *
 * File format is a flat map: { "relative/path.tsx": "[layer] (type) — exports: ... — N lines" }
 * We parse the rich description string into structured fields.
 */
export interface ContextEntry {
  path: string;
  layer: string | null;
  type: string | null;
  exports: string[];
  lines: number | null;
  raw: string;
}

export interface ContextMap {
  entries: ContextEntry[];
  layerCounts: Record<string, number>;
  typeCounts: Record<string, number>;
  fileCount: number;
  lastUpdated: string | null; // file mtime
}

const EMPTY: ContextMap = {
  entries: [],
  layerCounts: {},
  typeCounts: {},
  fileCount: 0,
  lastUpdated: null,
};

export function loadContextMap(cwd: string = getProjectCwd()): ContextMap {
  const path = join(cwd, '.aidos', 'context-map.json');
  if (!existsSync(path)) return { ...EMPTY };

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return { ...EMPTY };
  }
  if (!raw || typeof raw !== 'object') return { ...EMPTY };

  const entries: ContextEntry[] = [];
  const layerCounts: Record<string, number> = {};
  const typeCounts: Record<string, number> = {};

  for (const [filePath, rawDescription] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof rawDescription !== 'string') continue;
    const parsed = parseDescription(filePath, rawDescription);
    entries.push(parsed);
    if (parsed.layer) {
      layerCounts[parsed.layer] = (layerCounts[parsed.layer] ?? 0) + 1;
    }
    if (parsed.type) {
      typeCounts[parsed.type] = (typeCounts[parsed.type] ?? 0) + 1;
    }
  }

  let lastUpdated: string | null = null;
  try {
    lastUpdated = statSync(path).mtime.toISOString();
  } catch {
    // ignore
  }

  return {
    entries,
    layerCounts,
    typeCounts,
    fileCount: entries.length,
    lastUpdated,
  };
}

function parseDescription(filePath: string, description: string): ContextEntry {
  const layerMatch = description.match(/^\[([^\]]+)\]/);
  const typeMatch = description.match(/\(([^)]+)\)/);
  const exportsMatch = description.match(/exports:\s*([^—]+)/);
  const linesMatch = description.match(/(\d+)\s*lines?/);

  const exports = exportsMatch
    ? exportsMatch[1]
        .split(',')
        .map((e) => e.trim())
        .filter((e) => e.length > 0)
    : [];

  return {
    path: filePath,
    layer: layerMatch ? layerMatch[1].trim() : null,
    type: typeMatch ? typeMatch[1].trim() : null,
    exports,
    lines: linesMatch ? parseInt(linesMatch[1], 10) : null,
    raw: description,
  };
}
