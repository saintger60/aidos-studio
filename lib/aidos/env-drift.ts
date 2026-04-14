import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

/**
 * Compares the project's `.env`/`.env.local` against `.env.example`,
 * returning the delta. Used by the Governance tab to flag env drift
 * before the developer runs a build that crashes at boot.
 *
 *   required  — keys declared in .env.example (canonical list)
 *   present   — keys actually set in .env or .env.local
 *   missing   — declared but not set  → build breaker
 *   extra     — set but not declared  → usually harmless, flagged as warn
 *   ok        — no example file exists (treated as "no drift possible")
 */

export interface EnvDrift {
  hasExample: boolean;
  required: string[];
  present: string[];
  missing: string[];
  extra: string[];
  clean: boolean;
}

const EMPTY: EnvDrift = {
  hasExample: false,
  required: [],
  present: [],
  missing: [],
  extra: [],
  clean: true,
};

export function loadEnvDrift(cwd: string = getProjectCwd()): EnvDrift {
  const examplePath = join(cwd, '.env.example');
  if (!existsSync(examplePath)) {
    // No canonical list → we have nothing to compare against.
    const present = collectKeys(cwd, ['.env', '.env.local']);
    return {
      hasExample: false,
      required: [],
      present: Array.from(present).sort(),
      missing: [],
      extra: [],
      clean: true,
    };
  }

  const required = Array.from(collectKeys(cwd, ['.env.example'])).sort();
  const presentSet = collectKeys(cwd, ['.env', '.env.local']);
  const present = Array.from(presentSet).sort();
  const requiredSet = new Set(required);

  const missing = required.filter((k) => !presentSet.has(k));
  const extra = present.filter((k) => !requiredSet.has(k));

  return {
    hasExample: true,
    required,
    present,
    missing,
    extra,
    clean: missing.length === 0 && extra.length === 0,
  };
}

function collectKeys(cwd: string, files: string[]): Set<string> {
  const keys = new Set<string>();
  for (const file of files) {
    const path = join(cwd, file);
    if (!existsSync(path)) continue;
    let content: string;
    try {
      content = readFileSync(path, 'utf-8');
    } catch {
      continue;
    }
    for (const line of content.split('\n')) {
      const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=/);
      if (match) keys.add(match[1]);
    }
  }
  return keys;
}
