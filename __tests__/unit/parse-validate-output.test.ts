import { describe, it, expect } from 'vitest';
import { parseValidateOutput } from '@/lib/aidos/parse-validate-output';

describe('parseValidateOutput', () => {
  it('recognizes PASS status', () => {
    const out = '\n  GOVERNANCE: PASS (0 violations)\n';
    const res = parseValidateOutput(out);
    expect(res.result).toBe('PASS');
    expect(res.violationCount).toBe(0);
    expect(res.violations).toEqual([]);
  });

  it('parses FAIL with grouped violations', () => {
    const out = `
  GOVERNANCE: FAIL (3 violations)

  FILE_SIZE:
    src/huge.tsx:1 — 450 lines (limit: 300)
  LAYER_VIOLATION:
    src/ui/Button.tsx:42 — imports infrastructure
    src/ui/Form.tsx — imports domain from ui
`;
    const res = parseValidateOutput(out);
    expect(res.result).toBe('FAIL');
    expect(res.violationCount).toBe(3);
    expect(res.violations).toHaveLength(3);

    expect(res.violations[0]).toMatchObject({
      type: 'FILE_SIZE',
      file: 'src/huge.tsx',
      line: 1,
      message: '450 lines (limit: 300)',
      severity: 'minor',
    });
    expect(res.violations[1]).toMatchObject({
      type: 'LAYER_VIOLATION',
      file: 'src/ui/Button.tsx',
      line: 42,
      severity: 'major',
    });
    expect(res.violations[2]).toMatchObject({
      type: 'LAYER_VIOLATION',
      file: 'src/ui/Form.tsx',
      line: undefined,
    });
  });

  it('assigns severity based on type', () => {
    const out = `
  GOVERNANCE: FAIL (2 violations)

  SECRET_COMMITTED:
    .env:5 — API_KEY leaked
  TODO_COMMENT:
    src/x.ts:10 — TODO found
`;
    const res = parseValidateOutput(out);
    expect(res.violations[0].severity).toBe('critical');
    expect(res.violations[1].severity).toBe('minor');
  });

  it('returns UNKNOWN when stdout has no status line', () => {
    const res = parseValidateOutput('random output\nnothing recognizable');
    expect(res.result).toBe('UNKNOWN');
    expect(res.violations).toEqual([]);
  });

  it('ignores stray lines between violation blocks', () => {
    const out = `
  GOVERNANCE: FAIL (1 violations)

  FILE_SIZE:
    src/huge.tsx:1 — 450 lines (limit: 300)

other debug noise

`;
    const res = parseValidateOutput(out);
    expect(res.violations).toHaveLength(1);
  });

  it('handles violations with multi-word file paths', () => {
    const out = `
  GOVERNANCE: FAIL (1 violations)

  HARDCODED_STRING:
    src/components/my-complex-name.tsx:88 — hardcoded "foo"
`;
    const res = parseValidateOutput(out);
    expect(res.violations[0].file).toBe('src/components/my-complex-name.tsx');
    expect(res.violations[0].message).toContain('hardcoded');
  });
});
