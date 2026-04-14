import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

/**
 * Mirrors the payload written by /api/aidos/actions/quality-score to
 * .aidos/last-quality-score.json. The Overview tab reads this file
 * server-side instead of re-spawning quality-score on every render.
 */

export interface QualityCategory {
  name: string;
  score: number;
  max: number;
  pct: number;
  checks: Array<{ name: string; pass: boolean }>;
}

export interface LastQualityScore {
  capturedAt: string | null;
  score: number | null; // 0..100
  categories: QualityCategory[];
}

const EMPTY: LastQualityScore = {
  capturedAt: null,
  score: null,
  categories: [],
};

export function loadLastQualityScore(cwd: string = getProjectCwd()): LastQualityScore {
  const path = join(cwd, '.aidos', 'last-quality-score.json');
  if (!existsSync(path)) return { ...EMPTY, categories: [] };
  try {
    const raw = JSON.parse(readFileSync(path, 'utf-8'));
    if (!raw || typeof raw !== 'object') return { ...EMPTY, categories: [] };
    const obj = raw as Record<string, unknown>;
    return {
      capturedAt: typeof obj.capturedAt === 'string' ? obj.capturedAt : null,
      score: typeof obj.score === 'number' ? obj.score : null,
      categories: Array.isArray(obj.categories)
        ? (obj.categories as unknown[])
            .filter((c): c is Record<string, unknown> => !!c && typeof c === 'object')
            .map((c) => ({
              name: typeof c.name === 'string' ? c.name : 'unknown',
              score: typeof c.score === 'number' ? c.score : 0,
              max: typeof c.max === 'number' ? c.max : 0,
              pct: typeof c.pct === 'number' ? c.pct : 0,
              checks: Array.isArray(c.checks)
                ? (c.checks as unknown[])
                    .filter((k): k is Record<string, unknown> => !!k && typeof k === 'object')
                    .map((k) => ({
                      name: typeof k.name === 'string' ? k.name : '',
                      pass: k.pass === true,
                    }))
                : [],
            }))
        : [],
    };
  } catch {
    return { ...EMPTY, categories: [] };
  }
}

export function gradeForScore(score: number | null): 'A' | 'B' | 'C' | 'D' | 'F' | null {
  if (score === null || !Number.isFinite(score)) return null;
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 60) return 'C';
  if (score >= 40) return 'D';
  return 'F';
}
