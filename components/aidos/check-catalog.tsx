'use client';

import { useMemo, useState } from 'react';
import { CHECK_CATALOG, catalogCategories, filterCatalog } from '@/lib/aidos/check-catalog';
import type { Severity } from '@/lib/aidos/violations';
import { cn } from '@/lib/utils';

export interface CheckCatalogLabels {
  subtitle: string;
  searchPlaceholder: string;
  severity: string;
  category: string;
  countTemplate: string; // e.g. "{shown}/{total} checks" — we interpolate client-side
  noResults: string;
  muteAll: string;
  unmuteAll: string;
}

interface CheckCatalogProps {
  disabled: string[];
  onToggle: (type: string) => void;
  onBulk: (types: string[], next: boolean) => void;
  labels: CheckCatalogLabels;
}

const SEVERITIES: Array<Severity | 'all'> = ['all', 'critical', 'major', 'minor'];

const SEV_TONE: Record<Exclude<Severity, 'unknown'>, string> = {
  critical: 'border-state-err/50 text-state-err',
  major: 'border-state-warn/50 text-state-warn',
  minor: 'border-fg-comment/50 text-fg-dim',
};

export function CheckCatalog({ disabled, onToggle, onBulk, labels }: CheckCatalogProps) {
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState<Severity | 'all'>('all');
  const [category, setCategory] = useState<string>('all');

  const categories = useMemo(() => ['all', ...catalogCategories()], []);
  const filtered = useMemo(
    () => filterCatalog(CHECK_CATALOG, { query, severity, category }),
    [query, severity, category]
  );
  const disabledSet = useMemo(() => new Set(disabled), [disabled]);

  function muteVisible(next: boolean) {
    onBulk(filtered.map((c) => c.type), next);
  }

  return (
    <div data-testid="check-catalog">
      <p className="text-[11px] text-fg-comment">{labels.subtitle}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={labels.searchPlaceholder}
          className="flex-1 rounded-panel border border-border bg-bg px-3 py-1.5 text-xs text-fg placeholder:text-fg-comment focus:border-amber focus:outline-none"
          data-testid="check-catalog-search"
        />
        <span className="text-[10px] text-fg-comment tabular-nums">
          {labels.countTemplate
            .replace('{shown}', String(filtered.length))
            .replace('{total}', String(CHECK_CATALOG.length))}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px]">
        <div className="flex items-center gap-1">
          <span className="text-fg-comment">{labels.severity}:</span>
          {SEVERITIES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSeverity(s)}
              className={cn(
                'rounded-pill border px-2 py-0.5',
                severity === s
                  ? 'border-amber bg-amber/15 text-amber-bright'
                  : 'border-border text-fg-dim hover:border-border-strong'
              )}
              data-testid={`check-catalog-sev-${s}`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <span className="text-fg-comment">{labels.category}:</span>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={cn(
                'rounded-pill border px-2 py-0.5',
                category === c
                  ? 'border-amber bg-amber/15 text-amber-bright'
                  : 'border-border text-fg-dim hover:border-border-strong'
              )}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => muteVisible(true)}
            className="rounded-pill border border-border px-2 py-0.5 text-fg-dim hover:border-border-strong hover:text-fg"
            data-testid="check-catalog-mute-all"
          >
            {labels.muteAll}
          </button>
          <button
            type="button"
            onClick={() => muteVisible(false)}
            className="rounded-pill border border-border px-2 py-0.5 text-fg-dim hover:border-border-strong hover:text-fg"
            data-testid="check-catalog-unmute-all"
          >
            {labels.unmuteAll}
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-4 text-xs text-fg-comment">{labels.noResults}</p>
      ) : (
        <ul className="mt-4 max-h-[420px] divide-y divide-border overflow-y-auto rounded-panel border border-border bg-bg/60">
          {filtered.map((c) => {
            const isMuted = disabledSet.has(c.type);
            const sevTone = c.severity === 'unknown' ? SEV_TONE.minor : SEV_TONE[c.severity];
            return (
              <li
                key={c.type}
                className="flex items-start gap-3 px-4 py-3"
                data-testid={`check-row-${c.type}`}
              >
                <span
                  className={cn(
                    'shrink-0 rounded-pill border px-2 py-0.5 text-[9px] uppercase tracking-wider',
                    sevTone
                  )}
                >
                  {c.severity}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs">
                    <span className="text-amber">{c.type}</span>
                    <span className="mx-1 text-syntax-punct">·</span>
                    <span className="text-fg">{c.title}</span>
                    <span className="ml-2 rounded-pill border border-border px-1.5 text-[9px] text-fg-comment">
                      {c.category}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-fg-dim">{c.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!isMuted}
                  aria-label={`Toggle ${c.type}`}
                  onClick={() => onToggle(c.type)}
                  className={cn(
                    'relative h-[22px] w-10 shrink-0 rounded-pill border transition-colors',
                    !isMuted ? 'border-amber bg-amber/20' : 'border-border bg-bg'
                  )}
                  data-testid={`check-toggle-${c.type}`}
                >
                  <span
                    className={cn(
                      'absolute top-[2px] h-[14px] w-[14px] rounded-full transition-transform',
                      !isMuted ? 'translate-x-[20px] bg-amber' : 'translate-x-[2px] bg-fg-dim'
                    )}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
