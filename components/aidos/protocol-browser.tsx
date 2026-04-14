'use client';

import { useMemo, useState } from 'react';
import type { ProtocolIndex, ProtocolMeta } from '@/lib/aidos/protocols-shared';
import { filterProtocols } from '@/lib/aidos/protocols-shared';
import { cn } from '@/lib/utils';

export interface ProtocolBrowserLabels {
  searchPlaceholder: string;
  domain: string;
  taskType: string;
  allFilter: string;
  countTemplate: string; // "{shown}/{total}"
  noResults: string;
  noFrontmatter: string;
  triggers: string;
}

interface ProtocolBrowserProps {
  index: ProtocolIndex;
  labels: ProtocolBrowserLabels;
}

export function ProtocolBrowser({ index, labels }: ProtocolBrowserProps) {
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState<string>('all');
  const [taskType, setTaskType] = useState<string>('all');

  const domains = useMemo(() => ['all', ...index.domains], [index.domains]);
  const taskTypes = useMemo(() => ['all', ...index.taskTypes], [index.taskTypes]);
  const filtered = useMemo(
    () => filterProtocols(index, { query, domain, taskType }),
    [index, query, domain, taskType]
  );

  return (
    <div data-testid="protocol-browser">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={labels.searchPlaceholder}
          className="flex-1 rounded-panel border border-border bg-bg px-3 py-1.5 text-xs text-fg placeholder:text-fg-comment focus:border-amber focus:outline-none"
          data-testid="protocol-search"
        />
        <span className="text-[10px] text-fg-comment tabular-nums">
          {labels.countTemplate
            .replace('{shown}', String(filtered.length))
            .replace('{total}', String(index.totalCount))}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px]">
        <FilterGroup
          label={labels.domain}
          options={domains}
          value={domain}
          onChange={setDomain}
          allLabel={labels.allFilter}
          testidPrefix="protocol-domain"
        />
        <FilterGroup
          label={labels.taskType}
          options={taskTypes}
          value={taskType}
          onChange={setTaskType}
          allLabel={labels.allFilter}
          testidPrefix="protocol-tasktype"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="mt-4 text-xs text-fg-comment" data-testid="protocol-browser-empty">
          {labels.noResults}
        </p>
      ) : (
        <ul className="mt-4 max-h-[480px] divide-y divide-border overflow-y-auto rounded-panel border border-border bg-bg/60">
          {filtered.map((p) => (
            <ProtocolRow
              key={p.filename}
              p={p}
              labels={{ noFrontmatter: labels.noFrontmatter, triggers: labels.triggers }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function FilterGroup({
  label,
  options,
  value,
  onChange,
  allLabel,
  testidPrefix,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  allLabel: string;
  testidPrefix: string;
}) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-fg-comment">{label}:</span>
      {options.slice(0, 12).map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={cn(
            'rounded-pill border px-2 py-0.5',
            value === opt
              ? 'border-amber bg-amber/15 text-amber-bright'
              : 'border-border text-fg-dim hover:border-border-strong'
          )}
          data-testid={`${testidPrefix}-${opt}`}
        >
          {opt === 'all' ? allLabel : opt}
        </button>
      ))}
    </div>
  );
}

function ProtocolRow({
  p,
  labels,
}: {
  p: ProtocolMeta;
  labels: { noFrontmatter: string; triggers: string };
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3" data-testid={`protocol-row-${p.id}`}>
      <span
        className={cn(
          'shrink-0 rounded-pill border px-2 py-0.5 text-[9px] tabular-nums',
          p.weight >= 8
            ? 'border-amber/50 text-amber'
            : p.weight >= 5
              ? 'border-fg-dim/40 text-fg-dim'
              : 'border-border text-fg-comment'
        )}
        title="routing weight"
      >
        w{p.weight}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs">
          <span className="text-amber">{p.id}</span>
          <span className="mx-1 text-syntax-punct">·</span>
          <span className="text-fg">{p.title}</span>
          {!p.hasFrontmatter && (
            <span className="ml-2 rounded-pill border border-state-warn/40 px-1.5 text-[9px] text-state-warn">
              {labels.noFrontmatter}
            </span>
          )}
        </p>
        {p.triggers.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {p.triggers.slice(0, 8).map((t) => (
              <span
                key={t}
                className="rounded-pill border border-border px-1.5 text-[9px] text-fg-dim"
              >
                {t}
              </span>
            ))}
            {p.triggers.length > 8 && (
              <span className="text-[9px] text-fg-comment">+{p.triggers.length - 8}</span>
            )}
          </div>
        )}
        {p.domains.length > 0 && (
          <p className="mt-1 text-[10px] text-fg-comment">
            {p.domains.join(' · ')}
            {p.taskTypes.length > 0 && <span> · {p.taskTypes.join(', ')}</span>}
          </p>
        )}
      </div>
    </li>
  );
}
