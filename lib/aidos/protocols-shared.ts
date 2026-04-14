// Pure protocol types + filter helpers. NO Node.js imports — safe to use
// from `'use client'` components. The fs-backed loader lives in protocols.ts
// and re-exports from this file so existing server-side imports still work.

export interface ProtocolMeta {
  id: string;
  title: string;
  filename: string;
  triggers: string[];
  domains: string[];
  taskTypes: string[];
  weight: number;
  hasFrontmatter: boolean;
}

export interface ProtocolIndex {
  protocols: ProtocolMeta[];
  totalCount: number;
  domains: string[];
  taskTypes: string[];
}

export interface ProtocolFilters {
  query?: string;
  domain?: string | 'all';
  taskType?: string | 'all';
  hasFrontmatter?: boolean;
}

export function filterProtocols(
  index: ProtocolIndex,
  opts: ProtocolFilters
): ProtocolMeta[] {
  const { query = '', domain = 'all', taskType = 'all', hasFrontmatter } = opts;
  const q = query.trim().toLowerCase();
  return index.protocols.filter((p) => {
    if (domain !== 'all' && !p.domains.includes(domain)) return false;
    if (taskType !== 'all' && !p.taskTypes.includes(taskType)) return false;
    if (hasFrontmatter !== undefined && p.hasFrontmatter !== hasFrontmatter) return false;
    if (!q) return true;
    if (p.id.toLowerCase().includes(q)) return true;
    if (p.title.toLowerCase().includes(q)) return true;
    if (p.triggers.some((t) => t.toLowerCase().includes(q))) return true;
    if (p.domains.some((d) => d.toLowerCase().includes(q))) return true;
    return false;
  });
}
