import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { loadGateHistory } from '@/lib/aidos/gate-history';
import { loadCheckpoint } from '@/lib/aidos/checkpoint';
import { loadContextMap } from '@/lib/aidos/context-map';
import { loadAidosConfig } from '@/lib/aidos/aidos-config';
import { loadLastViolations, severityOf } from '@/lib/aidos/violations';

let testDir: string;

beforeEach(() => {
  testDir = join(tmpdir(), `aidos-loaders-test-${Date.now()}-${Math.random()}`);
  mkdirSync(join(testDir, '.aidos'), { recursive: true });
});

afterEach(() => {
  if (existsSync(testDir)) rmSync(testDir, { recursive: true, force: true });
});

function write(name: string, content: unknown) {
  writeFileSync(
    join(testDir, '.aidos', name),
    typeof content === 'string' ? content : JSON.stringify(content, null, 2)
  );
}

function writeRoot(name: string, content: unknown) {
  writeFileSync(
    join(testDir, name),
    typeof content === 'string' ? content : JSON.stringify(content, null, 2)
  );
}

// ── gate-history ──

describe('loadGateHistory', () => {
  it('returns empty history when file missing', () => {
    const h = loadGateHistory(testDir);
    expect(h.runs).toEqual([]);
    expect(h.lastRun).toBeNull();
    expect(h.passRate).toBe(0);
    expect(h.totalRuns).toBe(0);
  });

  it('returns empty history when file malformed', () => {
    write('gate-history.json', '{ not json');
    const h = loadGateHistory(testDir);
    expect(h.totalRuns).toBe(0);
  });

  it('parses valid runs + computes pass rate', () => {
    write('gate-history.json', {
      runs: [
        {
          result: 'PASS',
          durationMs: 5000,
          steps: [{ name: 'lint', result: 'PASS', durationMs: 500 }],
          timestamp: '2026-04-14T10:00:00Z',
          mode: 'fast',
        },
        {
          result: 'FAIL',
          durationMs: 7000,
          steps: [{ name: 'lint', result: 'FAIL', durationMs: 600 }],
          timestamp: '2026-04-14T11:00:00Z',
          mode: 'dev',
        },
        {
          result: 'PASS',
          durationMs: 6000,
          steps: [{ name: 'lint', result: 'PASS', durationMs: 550 }],
          timestamp: '2026-04-14T12:00:00Z',
          mode: 'full',
        },
      ],
    });
    const h = loadGateHistory(testDir);
    expect(h.totalRuns).toBe(3);
    expect(h.passRate).toBeCloseTo(2 / 3);
    expect(h.lastRun?.result).toBe('PASS');
    expect(h.avgDurationMs).toBe(6000);
  });

  it('aggregates failing steps across runs', () => {
    write('gate-history.json', {
      runs: [
        {
          result: 'FAIL',
          durationMs: 1000,
          steps: [
            { name: 'lint', result: 'FAIL', durationMs: 100 },
            { name: 'tsc', result: 'PASS', durationMs: 900 },
          ],
          timestamp: '',
          mode: 'dev',
        },
        {
          result: 'FAIL',
          durationMs: 1000,
          steps: [
            { name: 'lint', result: 'FAIL', durationMs: 100 },
            { name: 'tsc', result: 'FAIL', durationMs: 900 },
          ],
          timestamp: '',
          mode: 'dev',
        },
      ],
    });
    const h = loadGateHistory(testDir);
    expect(h.failingSteps[0]).toEqual({ step: 'lint', failCount: 2 });
    expect(h.failingSteps[1]).toEqual({ step: 'tsc', failCount: 1 });
  });

  it('handles runs with unknown result as ERROR', () => {
    write('gate-history.json', { runs: [{ result: 'WEIRD', steps: [], timestamp: '', mode: '' }] });
    const h = loadGateHistory(testDir);
    expect(h.runs[0].result).toBe('ERROR');
  });
});

// ── checkpoint ──

describe('loadCheckpoint', () => {
  it('returns empty checkpoint when file missing', () => {
    const c = loadCheckpoint(testDir);
    expect(c.completed).toEqual([]);
    expect(c.inProgress).toBeNull();
    expect(c.totalCompleted).toBe(0);
  });

  it('parses a full checkpoint', () => {
    write('checkpoint.json', {
      completed: ['T1.1.1', 'T1.1.2'],
      failed: [{ taskId: 'T1.2.1', reason: 'build failed', timestamp: '2026-04-14T09:15:00Z', retryCount: 2 }],
      inProgress: 'T1.2.2',
      history: [{ action: 'complete', taskId: 'T1.1.1', timestamp: '2026-04-14T08:00:00Z' }],
      startedAt: '2026-04-14T07:00:00Z',
      lastUpdated: '2026-04-14T10:00:00Z',
    });
    const c = loadCheckpoint(testDir);
    expect(c.totalCompleted).toBe(2);
    expect(c.inProgress).toBe('T1.2.2');
    expect(c.failed[0].retryCount).toBe(2);
    expect(c.history[0].action).toBe('complete');
  });

  it('tolerates missing optional fields', () => {
    write('checkpoint.json', { completed: ['T1.1.1'] });
    const c = loadCheckpoint(testDir);
    expect(c.totalCompleted).toBe(1);
    expect(c.failed).toEqual([]);
    expect(c.inProgress).toBeNull();
  });
});

// ── context-map ──

describe('loadContextMap', () => {
  it('returns empty when file missing', () => {
    const m = loadContextMap(testDir);
    expect(m.fileCount).toBe(0);
    expect(m.entries).toEqual([]);
  });

  it('parses layer + type + exports + lines from description', () => {
    write('context-map.json', {
      'src/components/Button.tsx': '[ui] (component) — exports: Button, ButtonProps — 156 lines',
      'src/api/auth.ts': '[api] (api) — exports: loginUser, logoutUser — 234 lines',
      'src/utils/helpers.ts': '[utility] (utility) — exports: formatDate, parseJSON — 89 lines',
    });
    const m = loadContextMap(testDir);
    expect(m.fileCount).toBe(3);
    const btn = m.entries.find((e) => e.path === 'src/components/Button.tsx')!;
    expect(btn.layer).toBe('ui');
    expect(btn.type).toBe('component');
    expect(btn.exports).toEqual(['Button', 'ButtonProps']);
    expect(btn.lines).toBe(156);
    expect(m.layerCounts.ui).toBe(1);
    expect(m.layerCounts.api).toBe(1);
    expect(m.typeCounts.component).toBe(1);
  });

  it('tolerates malformed description strings', () => {
    write('context-map.json', { 'src/odd.ts': 'just text no brackets' });
    const m = loadContextMap(testDir);
    expect(m.fileCount).toBe(1);
    expect(m.entries[0].layer).toBeNull();
    expect(m.entries[0].type).toBeNull();
    expect(m.entries[0].exports).toEqual([]);
  });
});

// ── aidos-config ──

describe('loadAidosConfig', () => {
  it('returns empty config when file missing', () => {
    const c = loadAidosConfig(testDir);
    expect(c.adapter).toBeNull();
    expect(c.gateSteps).toEqual([]);
  });

  it('parses a full aidos.config.json', () => {
    writeRoot('aidos.config.json', {
      adapter: 'nextjs',
      preset: 'startup-mvp',
      layers: { ui: 'components', domain: 'domain' },
      layerRules: { ui: ['domain', 'app'], domain: [] },
      fileSizeLimits: { ui: 300, domain: 250 },
      forbiddenPatterns: ['eval\\(', 'Function\\('],
      gateSteps: [
        { name: 'lint', cmd: 'npm run lint', devSkip: true },
        { name: 'tsc', cmd: 'npx tsc --noEmit' },
      ],
      governance: {
        level: 'standard',
        gateMode: 'dev',
        requirePlan: true,
        requireCompletionReport: true,
      },
      commitProtocol: {
        conventionalCommits: true,
        autoCommitOnPass: true,
        autoPush: true,
        requireHooks: true,
      },
    });
    const c = loadAidosConfig(testDir);
    expect(c.adapter).toBe('nextjs');
    expect(c.preset).toBe('startup-mvp');
    expect(c.layerRules.ui).toEqual(['domain', 'app']);
    expect(c.fileSizeLimits.ui).toBe(300);
    expect(c.forbiddenPatterns).toHaveLength(2);
    expect(c.gateSteps[0].devSkip).toBe(true);
    expect(c.governance?.level).toBe('standard');
    expect(c.commitProtocol?.autoPush).toBe(true);
  });
});

// ── violations ──

describe('severityOf', () => {
  it('classifies critical types', () => {
    expect(severityOf('SECRET_COMMITTED')).toBe('critical');
    expect(severityOf('MONEY_FLOAT_MATH')).toBe('critical');
    expect(severityOf('ENV_MISSING')).toBe('critical');
  });

  it('classifies major types', () => {
    expect(severityOf('LAYER_VIOLATION')).toBe('major');
    expect(severityOf('MISSING_POSTCSS_CONFIG')).toBe('major');
    expect(severityOf('ACCESSIBILITY')).toBe('major');
  });

  it('classifies minor types', () => {
    expect(severityOf('FILE_SIZE')).toBe('minor');
    expect(severityOf('TODO_COMMENT')).toBe('minor');
    expect(severityOf('INLINE_STYLE')).toBe('minor');
  });

  it('unknown types fall back to unknown', () => {
    expect(severityOf('NEVER_SEEN_TYPE')).toBe('unknown');
  });
});

describe('loadLastViolations', () => {
  it('returns empty when file missing', () => {
    const v = loadLastViolations(testDir);
    expect(v.totalCount).toBe(0);
    expect(v.bySeverity.critical).toBe(0);
    expect(v.capturedAt).toBeNull();
  });

  it('parses violations and classifies severity', () => {
    write('last-violations.json', {
      capturedAt: '2026-04-14T10:00:00Z',
      mode: 'full',
      result: 'FAIL',
      violations: [
        { type: 'SECRET_COMMITTED', file: 'src/config.ts', message: 'API key leaked', line: 42 },
        { type: 'FILE_SIZE', file: 'src/huge.tsx', message: '500 lines (limit: 300)', line: 1 },
        { type: 'LAYER_VIOLATION', file: 'src/ui/Button.tsx', message: 'imports infrastructure' },
      ],
    });
    const v = loadLastViolations(testDir);
    expect(v.totalCount).toBe(3);
    expect(v.bySeverity.critical).toBe(1);
    expect(v.bySeverity.major).toBe(1);
    expect(v.bySeverity.minor).toBe(1);
    expect(v.byType.SECRET_COMMITTED).toBe(1);
    expect(v.result).toBe('FAIL');
    expect(v.capturedAt).toBe('2026-04-14T10:00:00Z');
  });

  it('tolerates missing line numbers', () => {
    write('last-violations.json', {
      violations: [{ type: 'LAYER_VIOLATION', file: 'a.ts', message: 'x' }],
    });
    const v = loadLastViolations(testDir);
    expect(v.violations[0].line).toBeUndefined();
  });

  it('malformed file → empty', () => {
    write('last-violations.json', 'not json at all');
    const v = loadLastViolations(testDir);
    expect(v.totalCount).toBe(0);
  });
});
