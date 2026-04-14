import type { PlanDecision } from '@/lib/aidos/plan';
import type { MemoryDecision } from '@/lib/aidos/memory';
import type { Translator } from '@/lib/aidos/i18n';
import { cn } from '@/lib/utils';

interface DecisionListProps {
  planDecisions: PlanDecision[];
  memoryDecisions: MemoryDecision[];
  t: Translator;
}

interface MergedDecision {
  id: string;
  title: string;
  rationale: string;
  alternatives: string[];
  date: string;
  source: 'plan' | 'memory';
}

/**
 * Merges plan.decisions[] (from plan.json) and memory.decisions[] (from
 * .aidos/memory/index.json) into a single deduplicated list.
 *
 * Plan decisions are canonical for ADRs declared at planning time; memory
 * decisions are canonical for ADRs saved interactively through the panel.
 * When both sources have the same id, plan wins (has richer structure).
 */
function mergeDecisions(
  planDecisions: PlanDecision[],
  memoryDecisions: MemoryDecision[]
): MergedDecision[] {
  const byId = new Map<string, MergedDecision>();

  for (const m of memoryDecisions) {
    byId.set(m.id, {
      id: m.id,
      title: m.title,
      rationale: '',
      alternatives: [],
      date: m.date,
      source: 'memory',
    });
  }

  for (const p of planDecisions) {
    byId.set(p.id, {
      id: p.id,
      title: p.title,
      rationale: p.rationale ?? '',
      alternatives: p.alternatives ?? [],
      date: p.date ?? '',
      source: 'plan',
    });
  }

  return Array.from(byId.values()).sort((a, b) => b.id.localeCompare(a.id));
}

export function DecisionList({ planDecisions, memoryDecisions, t }: DecisionListProps) {
  const merged = mergeDecisions(planDecisions, memoryDecisions);

  if (merged.length === 0) {
    return (
      <p className="text-xs text-fg-comment" data-testid="decisions-empty">
        {t('decisions.empty')}
      </p>
    );
  }

  return (
    <ul className="space-y-3" data-testid="decisions-list">
      {merged.map((d) => (
        <li
          key={d.id}
          className="rounded-panel border border-border bg-bg/60 p-4"
          data-testid={`decision-${d.id}`}
        >
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs">
                <span className="text-amber">{d.id}</span>
                <span className="mx-1 text-syntax-punct">·</span>
                <span className="text-fg">{d.title}</span>
              </p>
              {d.date && (
                <p className="mt-0.5 text-[10px] text-fg-comment">{d.date}</p>
              )}
            </div>
            <span
              className={cn(
                'shrink-0 rounded-pill border px-2 py-0.5 text-[9px] uppercase tracking-wider',
                d.source === 'plan'
                  ? 'border-amber/40 text-amber'
                  : 'border-border text-fg-dim'
              )}
            >
              {d.source === 'plan' ? t('decisions.sourcePlan') : t('decisions.sourceMemory')}
            </span>
          </div>

          {d.rationale && (
            <div className="mt-2">
              <p className="text-[10px] uppercase tracking-wider text-fg-comment">
                {t('decisions.rationale')}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-fg-dim">{d.rationale}</p>
            </div>
          )}

          {d.alternatives.length > 0 && (
            <div className="mt-2">
              <p className="text-[10px] uppercase tracking-wider text-fg-comment">
                {t('decisions.alternatives')}
              </p>
              <ul className="mt-0.5 flex flex-wrap gap-1.5">
                {d.alternatives.map((alt) => (
                  <li
                    key={alt}
                    className="rounded-pill border border-border px-2 py-0.5 text-[10px] text-fg-dim"
                  >
                    {alt}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
