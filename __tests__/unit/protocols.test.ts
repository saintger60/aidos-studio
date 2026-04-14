import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import {
  loadProtocolIndex,
  readProtocolBody,
  filterProtocols,
} from '@/lib/aidos/protocols';

let dir: string;

beforeEach(() => {
  dir = join(tmpdir(), `aidos-protocol-test-${Date.now()}-${Math.random()}`);
  mkdirSync(join(dir, '.aidos'), { recursive: true });
});

afterEach(() => {
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
});

function writeProtocol(filename: string, content: string) {
  writeFileSync(join(dir, '.aidos', filename), content);
}

describe('loadProtocolIndex', () => {
  it('returns empty index when .aidos/ missing', () => {
    rmSync(join(dir, '.aidos'), { recursive: true });
    const i = loadProtocolIndex(dir);
    expect(i.totalCount).toBe(0);
    expect(i.protocols).toEqual([]);
  });

  it('parses a well-formed frontmatter block', () => {
    writeProtocol(
      'api-strategy.md',
      [
        '---',
        'id: api-strategy',
        'title: API Strategy Protocol',
        'triggers: [api strategy, rest, graphql, grpc]',
        'domains: [api, backend]',
        'taskTypes: [discovery, feature]',
        'weight: 9',
        '---',
        '',
        '# API Strategy',
        'Body content here.',
      ].join('\n')
    );

    const i = loadProtocolIndex(dir);
    expect(i.totalCount).toBe(1);

    const p = i.protocols[0];
    expect(p.id).toBe('api-strategy');
    expect(p.title).toBe('API Strategy Protocol');
    expect(p.triggers).toEqual(['api strategy', 'rest', 'graphql', 'grpc']);
    expect(p.domains).toEqual(['api', 'backend']);
    expect(p.taskTypes).toEqual(['discovery', 'feature']);
    expect(p.weight).toBe(9);
    expect(p.hasFrontmatter).toBe(true);
  });

  it('surfaces files without frontmatter with defaults', () => {
    writeProtocol('raw-notes.md', '# Just a random notes file\nNo frontmatter here.');
    const i = loadProtocolIndex(dir);
    expect(i.totalCount).toBe(1);
    expect(i.protocols[0].hasFrontmatter).toBe(false);
    expect(i.protocols[0].id).toBe('raw-notes');
    expect(i.protocols[0].title).toBe('raw notes');
    expect(i.protocols[0].triggers).toEqual([]);
  });

  it('aggregates unique domains + taskTypes across files', () => {
    writeProtocol('a.md', '---\nid: a\ntitle: A\ndomains: [api, backend]\ntaskTypes: [feature]\n---\n');
    writeProtocol('b.md', '---\nid: b\ntitle: B\ndomains: [ui, frontend]\ntaskTypes: [feature, bugfix]\n---\n');
    const i = loadProtocolIndex(dir);
    expect(i.domains.sort()).toEqual(['api', 'backend', 'frontend', 'ui']);
    expect(i.taskTypes.sort()).toEqual(['bugfix', 'feature']);
  });

  it('sorts by weight desc, then title asc', () => {
    writeProtocol('low.md', '---\nid: low\ntitle: Low\nweight: 1\n---\n');
    writeProtocol('high.md', '---\nid: high\ntitle: High\nweight: 9\n---\n');
    writeProtocol('mid-a.md', '---\nid: mid-a\ntitle: Mid A\nweight: 5\n---\n');
    writeProtocol('mid-b.md', '---\nid: mid-b\ntitle: Mid B\nweight: 5\n---\n');
    const i = loadProtocolIndex(dir);
    expect(i.protocols.map((p) => p.id)).toEqual(['high', 'mid-a', 'mid-b', 'low']);
  });

  it('ignores non-md files', () => {
    writeProtocol('real.md', '---\nid: real\ntitle: Real\n---\n');
    writeFileSync(join(dir, '.aidos', 'ignore.txt'), 'not markdown');
    writeFileSync(join(dir, '.aidos', 'ignore.json'), '{}');
    const i = loadProtocolIndex(dir);
    expect(i.totalCount).toBe(1);
    expect(i.protocols[0].id).toBe('real');
  });
});

describe('readProtocolBody', () => {
  it('returns null for missing file', () => {
    expect(readProtocolBody('missing.md', dir)).toBeNull();
  });

  it('strips frontmatter + returns body', () => {
    writeProtocol(
      'x.md',
      [
        '---',
        'id: x',
        'title: X',
        '---',
        '',
        '# Heading',
        'Body text here.',
      ].join('\n')
    );
    const body = readProtocolBody('x.md', dir);
    expect(body).toContain('# Heading');
    expect(body).toContain('Body text here.');
    expect(body).not.toContain('---');
  });

  it('returns whole content when no frontmatter', () => {
    writeProtocol('plain.md', '# Plain\nNo frontmatter.');
    const body = readProtocolBody('plain.md', dir);
    expect(body).toContain('# Plain');
  });
});

describe('filterProtocols', () => {
  function seed() {
    writeProtocol('a.md', '---\nid: a\ntitle: Alpha\ntriggers: [auth, jwt]\ndomains: [api]\ntaskTypes: [feature]\nweight: 9\n---\n');
    writeProtocol('b.md', '---\nid: b\ntitle: Beta\ntriggers: [payment, stripe]\ndomains: [api, backend]\ntaskTypes: [feature]\nweight: 8\n---\n');
    writeProtocol('c.md', '---\nid: c\ntitle: Gamma\ntriggers: [ui, button]\ndomains: [frontend]\ntaskTypes: [bugfix]\nweight: 5\n---\n');
    return loadProtocolIndex(dir);
  }

  it('returns full list when no filter set', () => {
    const index = seed();
    expect(filterProtocols(index, {})).toHaveLength(3);
  });

  it('filters by domain', () => {
    const index = seed();
    const out = filterProtocols(index, { domain: 'frontend' });
    expect(out).toHaveLength(1);
    expect(out[0].id).toBe('c');
  });

  it('filters by taskType', () => {
    const index = seed();
    const out = filterProtocols(index, { taskType: 'bugfix' });
    expect(out.map((p) => p.id)).toEqual(['c']);
  });

  it('search matches title', () => {
    const index = seed();
    expect(filterProtocols(index, { query: 'alpha' }).map((p) => p.id)).toEqual(['a']);
  });

  it('search matches triggers (case-insensitive)', () => {
    const index = seed();
    expect(filterProtocols(index, { query: 'STRIPE' }).map((p) => p.id)).toEqual(['b']);
  });

  it('search matches domains', () => {
    const index = seed();
    expect(filterProtocols(index, { query: 'backend' }).map((p) => p.id)).toEqual(['b']);
  });

  it('combined filters stack', () => {
    const index = seed();
    const out = filterProtocols(index, { domain: 'api', taskType: 'feature' });
    expect(out.map((p) => p.id).sort()).toEqual(['a', 'b']);
  });
});
