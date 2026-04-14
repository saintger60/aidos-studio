import { existsSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

/**
 * Violation schema — matches the Violation interface in
 * ~/devos/core/governance/validate.ts (line 14-19).
 *
 * Gate runs write their full violation list to .aidos/last-violations.json
 * via our run-gate action. This loader is read-only; it doesn't spawn the
 * validator itself.
 */
export type Severity = 'critical' | 'major' | 'minor' | 'unknown';

export interface Violation {
  type: string;
  file: string;
  message: string;
  line?: number;
  severity: Severity;
}

export interface LastViolations {
  violations: Violation[];
  bySeverity: Record<Severity, number>;
  byType: Record<string, number>;
  totalCount: number;
  capturedAt: string | null; // ISO timestamp when the run finished
  mode: string | null;
  result: 'PASS' | 'FAIL' | 'ERROR' | null;
}

const EMPTY: LastViolations = {
  violations: [],
  bySeverity: { critical: 0, major: 0, minor: 0, unknown: 0 },
  byType: {},
  totalCount: 0,
  capturedAt: null,
  mode: null,
  result: null,
};

// Severity mapping mirrors the one in ~/devos/cli/migrate.mjs
const CRITICAL_TYPES = new Set([
  'SECRET_COMMITTED', 'SECRET_IN_EXAMPLE', 'RAW_ENV_ACCESS', 'PII_LOG', 'PII_IN_LOGS',
  'MONEY_FLOAT', 'MONEY_FLOAT_MATH', 'BAD_DATE_PARSE', 'DATE_STRING_PARSING',
  'DATE_ADD_NAIVE', 'NAIVE_DATE_ARITHMETIC', 'UNSAFE_REGEX', 'URL_CONCAT',
  'URL_STRING_CONCAT', 'TEMPLATE_URL_CONCAT', 'DOCKERFILE_ROOT_USER',
  'ACCESS_TOKEN_IN_RESPONSE', 'FETCH_WITHOUT_PARSE', 'EMPTY_CATCH',
  'ENV_MISSING', 'ENV_DRIFT',
]);

const MAJOR_TYPES = new Set([
  'MISSING_SECURITY_HEADERS', 'MISSING_LOADING', 'ARCHITECTURE', 'LAYER_VIOLATION',
  'FORBIDDEN_PATTERN', 'MISSING_TESTS', 'TEST_MISSING', 'API_FORMAT',
  'API_RESPONSE_FORMAT', 'UNPINNED_DEPS', 'MISSING_SBOM_WORKFLOW',
  'PREFERS_REDUCED_MOTION', 'ICON_BUTTON_NO_LABEL', 'ICON_BUTTON_ARIA_LABEL',
  'ACCESSIBILITY', 'SECURITY', 'SECURITY_SETUP', 'EXPLICIT_ANY',
  'LICENSE_VIOLATION', 'DEPENDENCY_LICENSE', 'MISSING_POSTCSS_CONFIG',
  'ERROR_HANDLING',
]);

const MINOR_TYPES = new Set([
  'FILE_SIZE', 'TODO_COMMENT', 'DUPLICATE_IMPORT', 'HARDCODED_STRING',
  'DESIGN_CONSISTENCY', 'INLINE_STYLE', 'RAW_COLOR', 'TURKISH_CHARACTER',
  'TURKISH_QUALITY', 'USE_CLIENT_MISUSE', 'DOC_GUARD', 'DUPLICATE_HTTP_CLIENT',
  'LOADING_STATE',
]);

export function severityOf(type: string): Severity {
  if (CRITICAL_TYPES.has(type)) return 'critical';
  if (MAJOR_TYPES.has(type)) return 'major';
  if (MINOR_TYPES.has(type)) return 'minor';
  return 'unknown';
}

export function loadLastViolations(cwd: string = getProjectCwd()): LastViolations {
  const path = join(cwd, '.aidos', 'last-violations.json');
  if (!existsSync(path)) return { ...EMPTY, bySeverity: { ...EMPTY.bySeverity }, byType: {} };

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return { ...EMPTY, bySeverity: { ...EMPTY.bySeverity }, byType: {} };
  }
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY, bySeverity: { ...EMPTY.bySeverity }, byType: {} };
  }
  const obj = raw as Record<string, unknown>;

  const rawList = Array.isArray(obj.violations) ? obj.violations : [];
  const violations: Violation[] = rawList
    .filter((v): v is Record<string, unknown> => !!v && typeof v === 'object')
    .map((v) => {
      const type = typeof v.type === 'string' ? v.type : 'UNKNOWN';
      return {
        type,
        file: typeof v.file === 'string' ? v.file : '',
        message: typeof v.message === 'string' ? v.message : '',
        line: typeof v.line === 'number' ? v.line : undefined,
        severity: severityOf(type),
      };
    });

  const bySeverity: Record<Severity, number> = { critical: 0, major: 0, minor: 0, unknown: 0 };
  const byType: Record<string, number> = {};
  for (const v of violations) {
    bySeverity[v.severity]++;
    byType[v.type] = (byType[v.type] ?? 0) + 1;
  }

  let capturedAt: string | null = typeof obj.capturedAt === 'string' ? obj.capturedAt : null;
  if (!capturedAt) {
    try {
      capturedAt = statSync(path).mtime.toISOString();
    } catch {
      // ignore
    }
  }

  return {
    violations,
    bySeverity,
    byType,
    totalCount: violations.length,
    capturedAt,
    mode: typeof obj.mode === 'string' ? obj.mode : null,
    result: obj.result === 'PASS' || obj.result === 'FAIL' || obj.result === 'ERROR'
      ? obj.result
      : null,
  };
}
