import { existsSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

/**
 * Resolves the absolute path to the AIDeveloperOS install (~/devos by default).
 *
 * Resolution order:
 *   1. process.env.AIDOS_ROOT or DEVOS_ROOT (legacy)
 *   2. ~/aidos, ~/devos, ~/Documents/aidos
 *
 * Returns null if nothing found — callers must guard.
 */
export function findAidosRoot(): string | null {
  const envRoot = process.env.AIDOS_ROOT || process.env.DEVOS_ROOT;
  if (envRoot && existsSync(join(envRoot, 'core', 'governance', 'validate.ts'))) {
    return envRoot;
  }
  const candidates = [
    join(homedir(), 'aidos'),
    join(homedir(), 'devos'),
    join(homedir(), 'Documents', 'aidos'),
  ];
  for (const c of candidates) {
    if (existsSync(join(c, 'core', 'governance', 'validate.ts'))) return c;
  }
  return null;
}
