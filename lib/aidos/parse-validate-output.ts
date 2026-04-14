import type { Violation } from '@/lib/aidos/violations';
import { severityOf } from '@/lib/aidos/violations';

/**
 * Parses the stdout of ~/devos/core/governance/validate.ts into structured
 * Violation objects. The script prints:
 *
 *   GOVERNANCE: FAIL (N violations)
 *
 *   TYPE_NAME:
 *     path/to/file.ts:42 — message text
 *     path/to/other.ts — message with no line
 *   OTHER_TYPE:
 *     ...
 *
 * On PASS:
 *
 *   GOVERNANCE: PASS (0 violations)
 *
 * We match type headers (trimmed, ends with colon) and violation rows
 * (indented, contain " — "). Anything else is ignored so we don't choke
 * on stray log lines.
 */
export interface ParsedGateResult {
  result: 'PASS' | 'FAIL' | 'UNKNOWN';
  violationCount: number;
  violations: Violation[];
}

const TYPE_HEADER = /^\s{2}([A-Z][A-Z0-9_]*):\s*$/;
const VIOLATION_ROW = /^\s{4,}([^:]+?)(?::(\d+))?\s+—\s+(.*)$/;
const STATUS_LINE_PASS = /GOVERNANCE:\s*PASS/;
const STATUS_LINE_FAIL = /GOVERNANCE:\s*FAIL\s*\((\d+)\s+violation/i;

export function parseValidateOutput(stdout: string): ParsedGateResult {
  const lines = stdout.split('\n');

  // Detect PASS / FAIL status
  let status: 'PASS' | 'FAIL' | 'UNKNOWN' = 'UNKNOWN';
  let declaredCount = 0;
  for (const line of lines) {
    if (STATUS_LINE_PASS.test(line)) {
      status = 'PASS';
      break;
    }
    const failMatch = line.match(STATUS_LINE_FAIL);
    if (failMatch) {
      status = 'FAIL';
      declaredCount = parseInt(failMatch[1], 10);
      break;
    }
  }

  if (status === 'PASS') {
    return { result: 'PASS', violationCount: 0, violations: [] };
  }

  // Parse violation blocks
  const violations: Violation[] = [];
  let currentType: string | null = null;

  for (const line of lines) {
    const header = line.match(TYPE_HEADER);
    if (header) {
      currentType = header[1];
      continue;
    }
    if (!currentType) continue;
    const row = line.match(VIOLATION_ROW);
    if (!row) continue;
    const [, file, lineNumStr, message] = row;
    violations.push({
      type: currentType,
      file: file.trim(),
      line: lineNumStr ? parseInt(lineNumStr, 10) : undefined,
      message: message.trim(),
      severity: severityOf(currentType),
    });
  }

  return {
    result: status === 'FAIL' ? 'FAIL' : 'UNKNOWN',
    violationCount: declaredCount || violations.length,
    violations,
  };
}
