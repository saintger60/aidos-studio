import type { ContextMap } from '@/lib/aidos/context-map';
import type { Translator } from '@/lib/aidos/i18n';
import { cn } from '@/lib/utils';

interface ArchitectureDiagramProps {
  contextMap: ContextMap;
  t: Translator;
}

/**
 * Bar-style layer view: one horizontal bar per layer, width encodes
 * file count, with the total fill reflecting relative proportion.
 *
 * Not a proper node-edge graph (that's v3) — this gives the user a
 * quick "how much lives in each layer" glance, which is the first
 * question they ask about a new codebase.
 *
 * Empty state: tells the user to run `npm run context:map` to populate.
 */
export function ArchitectureDiagram({ contextMap, t }: ArchitectureDiagramProps) {
  if (contextMap.fileCount === 0) {
    return (
      <div className="py-6 text-center">
        <p className="text-3xl text-amber-dim">layers/</p>
        <p className="mt-2 text-xs text-fg-comment">{t('architecture.empty')}</p>
        <pre className="mt-3 inline-block rounded-panel border border-border bg-bg px-3 py-1 text-[11px] text-fg-dim">
          $ npm run context:map
        </pre>
      </div>
    );
  }

  const entries = Object.entries(contextMap.layerCounts)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);

  const max = entries.length > 0 ? entries[0][1] : 1;

  return (
    <div>
      <ul className="space-y-2.5">
        {entries.map(([layer, count]) => {
          const pct = Math.round((count / max) * 100);
          return (
            <li key={layer} className="flex items-center gap-3">
              <span className="w-28 shrink-0 truncate text-xs text-fg">{layer}</span>
              <div className="relative h-5 flex-1 overflow-hidden rounded-panel border border-border bg-bg">
                <div
                  className={cn('h-full transition-[width]', layerColor(layer))}
                  style={{ width: `${Math.max(pct, 2)}%` }}
                />
                <span className="absolute inset-0 flex items-center px-2 text-[10px] text-fg-dim">
                  {count} {count === 1 ? 'file' : 'files'}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      {Object.keys(contextMap.typeCounts).length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
          {Object.entries(contextMap.typeCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([type, n]) => (
              <span
                key={type}
                className="rounded-pill border border-border px-2 py-0.5 text-[10px] text-fg-dim"
              >
                {type}: {n}
              </span>
            ))}
        </div>
      )}
      <p className="mt-3 text-[10px] text-fg-comment">
        {t('architecture.totalFiles', { n: contextMap.fileCount })}
        {contextMap.lastUpdated &&
          ` · ${t('architecture.updated')} ${new Date(contextMap.lastUpdated).toLocaleDateString()}`}
      </p>
    </div>
  );
}

function layerColor(layer: string): string {
  // Stable color per layer name so the same layer always gets the same tone
  const hash = [...layer].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const palette = [
    'bg-amber/60',
    'bg-state-ok/50',
    'bg-state-warn/50',
    'bg-syntax-keyword/40',
    'bg-syntax-string/40',
    'bg-syntax-number/50',
  ];
  return palette[hash % palette.length];
}
