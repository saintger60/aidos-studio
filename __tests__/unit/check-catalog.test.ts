import { describe, it, expect } from 'vitest';
import {
  CHECK_CATALOG,
  filterCatalog,
  catalogCategories,
} from '@/lib/aidos/check-catalog';

describe('CHECK_CATALOG', () => {
  it('contains all severity tiers', () => {
    const severities = new Set(CHECK_CATALOG.map((c) => c.severity));
    expect(severities.has('critical')).toBe(true);
    expect(severities.has('major')).toBe(true);
    expect(severities.has('minor')).toBe(true);
  });

  it('covers core categories', () => {
    const categories = catalogCategories();
    expect(categories).toContain('security');
    expect(categories).toContain('architecture');
    expect(categories).toContain('accessibility');
    expect(categories).toContain('quality');
  });

  it('each entry has the required shape', () => {
    for (const c of CHECK_CATALOG) {
      expect(c.type).toMatch(/^[A-Z][A-Z0-9_]*$/);
      expect(c.severity).toMatch(/^(critical|major|minor|unknown)$/);
      expect(c.title.length).toBeGreaterThan(0);
      expect(c.desc.length).toBeGreaterThan(0);
    }
  });

  it('no duplicate types', () => {
    const seen = new Set<string>();
    for (const c of CHECK_CATALOG) {
      expect(seen.has(c.type)).toBe(false);
      seen.add(c.type);
    }
  });
});

describe('filterCatalog', () => {
  it('returns the full catalog when no options set', () => {
    const out = filterCatalog(CHECK_CATALOG, {});
    expect(out.length).toBe(CHECK_CATALOG.length);
  });

  it('filters by severity=critical', () => {
    const out = filterCatalog(CHECK_CATALOG, { severity: 'critical' });
    expect(out.every((c) => c.severity === 'critical')).toBe(true);
    expect(out.length).toBeGreaterThan(0);
  });

  it('filters by category=security', () => {
    const out = filterCatalog(CHECK_CATALOG, { category: 'security' });
    expect(out.every((c) => c.category === 'security')).toBe(true);
  });

  it('query matches type / title / desc', () => {
    const out = filterCatalog(CHECK_CATALOG, { query: 'secret' });
    expect(out.length).toBeGreaterThan(0);
    expect(out.some((c) => c.type.startsWith('SECRET'))).toBe(true);
  });

  it('query is case-insensitive', () => {
    const a = filterCatalog(CHECK_CATALOG, { query: 'SECRET' });
    const b = filterCatalog(CHECK_CATALOG, { query: 'secret' });
    expect(a.length).toBe(b.length);
  });

  it('combined filters stack (severity + category)', () => {
    const out = filterCatalog(CHECK_CATALOG, { severity: 'critical', category: 'security' });
    expect(out.every((c) => c.severity === 'critical' && c.category === 'security')).toBe(true);
  });

  it('no match → empty', () => {
    const out = filterCatalog(CHECK_CATALOG, { query: 'zzzzz_never_exists' });
    expect(out).toEqual([]);
  });
});
