import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import {
  loadMemoryIndex,
  loadDecisionBody,
  scanDecisionsFromDisk,
  type MemoryDecision,
} from '@/lib/aidos/memory';

let dir: string;

beforeEach(() => {
  dir = join(tmpdir(), `aidos-memory-test-${Date.now()}-${Math.random()}`);
  mkdirSync(join(dir, '.aidos', 'memory', 'decisions'), { recursive: true });
});

afterEach(() => {
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
});

function writeIndex(content: unknown) {
  writeFileSync(
    join(dir, '.aidos', 'memory', 'index.json'),
    typeof content === 'string' ? content : JSON.stringify(content, null, 2)
  );
}

function writeDecision(filename: string, content: string) {
  writeFileSync(join(dir, '.aidos', 'memory', 'decisions', filename), content);
}

describe('loadMemoryIndex', () => {
  it('returns empty index when file missing', () => {
    const m = loadMemoryIndex(dir);
    expect(m.totalDecisions).toBe(0);
    expect(m.decisions).toEqual([]);
    expect(m.lastUpdated).toBeNull();
  });

  it('parses decisions + patterns from index.json', () => {
    writeIndex({
      decisions: [
        {
          id: 'ADR-001',
          title: 'Use React for UI',
          filename: 'ADR-001-use-react.md',
          date: '2026-04-14',
          keywords: ['react', 'ui'],
        },
        {
          id: 'ADR-002',
          title: 'Zod for validation',
          filename: 'ADR-002-zod.md',
          date: '2026-04-14',
          keywords: ['zod', 'validation'],
        },
      ],
      patterns: [
        {
          title: 'Error boundary wrapper',
          filename: 'error-boundary.md',
          keywords: ['error'],
          lastUpdated: '2026-04-14T10:00:00Z',
        },
      ],
      lastUpdated: '2026-04-14T10:00:00Z',
    });
    const m = loadMemoryIndex(dir);
    expect(m.totalDecisions).toBe(2);
    expect(m.totalPatterns).toBe(1);
    expect(m.decisions[0].id).toBe('ADR-001');
    expect(m.decisions[0].keywords).toEqual(['react', 'ui']);
    expect(m.patterns[0].title).toBe('Error boundary wrapper');
  });

  it('malformed index → empty', () => {
    writeIndex('{ not json');
    const m = loadMemoryIndex(dir);
    expect(m.totalDecisions).toBe(0);
  });

  it('skips decisions without id', () => {
    writeIndex({ decisions: [{ title: 'no id' }, { id: 'ADR-001', title: 'ok' }] });
    const m = loadMemoryIndex(dir);
    expect(m.totalDecisions).toBe(1);
    expect(m.decisions[0].id).toBe('ADR-001');
  });
});

describe('loadDecisionBody', () => {
  it('returns empty body when file missing', () => {
    const decision: MemoryDecision = {
      id: 'ADR-001',
      title: 'x',
      filename: 'missing.md',
      date: '',
      keywords: [],
    };
    expect(loadDecisionBody(decision, dir).body).toBe('');
  });

  it('strips frontmatter + extracts rationale', () => {
    writeDecision(
      'ADR-001-auth.md',
      [
        '---',
        'id: ADR-001',
        'title: Use JWT',
        'rationale: "Stateless scale for multi-region"',
        '---',
        '',
        '# Decision',
        'We chose JWT because session cookies do not multi-region well.',
      ].join('\n')
    );
    const decision: MemoryDecision = {
      id: 'ADR-001',
      title: 'Use JWT',
      filename: 'ADR-001-auth.md',
      date: '',
      keywords: [],
    };
    const { body, rationale } = loadDecisionBody(decision, dir);
    expect(rationale).toBe('Stateless scale for multi-region');
    expect(body).toContain('# Decision');
    expect(body).not.toContain('---');
  });

  it('handles files without frontmatter', () => {
    writeDecision('ADR-002-plain.md', '# Plain\nNo frontmatter here.');
    const decision: MemoryDecision = {
      id: 'ADR-002',
      title: 'x',
      filename: 'ADR-002-plain.md',
      date: '',
      keywords: [],
    };
    const { body, rationale } = loadDecisionBody(decision, dir);
    expect(rationale).toBeUndefined();
    expect(body).toContain('# Plain');
  });
});

describe('scanDecisionsFromDisk', () => {
  it('returns empty when decisions dir missing', () => {
    rmSync(join(dir, '.aidos', 'memory', 'decisions'), { recursive: true });
    expect(scanDecisionsFromDisk(dir)).toEqual([]);
  });

  it('finds ADR files and parses id + slug', () => {
    writeDecision('ADR-001-use-react.md', '# x');
    writeDecision('ADR-002-zod-schema.md', '# y');
    writeDecision('random-note.md', '# not an adr');
    const found = scanDecisionsFromDisk(dir);
    expect(found).toHaveLength(2);
    expect(found[0].id).toBe('ADR-001');
    expect(found[0].title).toBe('use react');
    expect(found[1].id).toBe('ADR-002');
  });

  it('results are sorted by id', () => {
    writeDecision('ADR-003-late.md', '');
    writeDecision('ADR-001-first.md', '');
    writeDecision('ADR-002-mid.md', '');
    const found = scanDecisionsFromDisk(dir);
    expect(found.map((d) => d.id)).toEqual(['ADR-001', 'ADR-002', 'ADR-003']);
  });
});
