import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

/**
 * Reads the last run of `core/security/secret-scanner.mjs` written by
 * /api/aidos/actions/scan-secrets into .aidos/last-secret-scan.json.
 */
export interface LastSecretScan {
  capturedAt: string | null;
  exitCode: number | null;
  clean: boolean;
  findings: string[];
}

const EMPTY: LastSecretScan = {
  capturedAt: null,
  exitCode: null,
  clean: true,
  findings: [],
};

export function loadLastSecretScan(cwd: string = getProjectCwd()): LastSecretScan {
  const path = join(cwd, '.aidos', 'last-secret-scan.json');
  if (!existsSync(path)) return { ...EMPTY, findings: [] };
  try {
    const raw = JSON.parse(readFileSync(path, 'utf-8'));
    if (!raw || typeof raw !== 'object') return { ...EMPTY, findings: [] };
    const obj = raw as Record<string, unknown>;
    return {
      capturedAt: typeof obj.capturedAt === 'string' ? obj.capturedAt : null,
      exitCode: typeof obj.exitCode === 'number' ? obj.exitCode : null,
      clean: obj.clean === true,
      findings: Array.isArray(obj.findings)
        ? obj.findings.filter((f): f is string => typeof f === 'string')
        : [],
    };
  } catch {
    return { ...EMPTY, findings: [] };
  }
}
