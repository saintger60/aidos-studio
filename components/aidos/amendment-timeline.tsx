import type { PlanAmendment } from '@/lib/aidos/plan';
import type { Translator } from '@/lib/aidos/i18n';

interface AmendmentTimelineProps {
  amendments: PlanAmendment[];
  t: Translator;
}

/**
 * Vertical timeline of plan amendments. Newest first. Each card shows the
 * description + reason + affected/new tasks + linked ADR.
 */
export function AmendmentTimeline({ amendments, t }: AmendmentTimelineProps) {
  if (amendments.length === 0) {
    return (
      <p className="text-xs text-fg-comment" data-testid="amendments-empty">
        {t('amendments.empty')}
      </p>
    );
  }

  const sorted = [...amendments].sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : 0));

  return (
    <ul className="space-y-3" data-testid="amendments-list">
      {sorted.map((a, i) => (
        <li
          key={a.id}
          className="relative rounded-panel border border-border bg-bg/60 p-4"
          data-testid={`amendment-${a.id}`}
        >
          {/* Connecting line between timeline items */}
          {i < sorted.length - 1 && (
            <span
              className="absolute bottom-[-12px] left-6 h-3 w-px bg-border"
              aria-hidden="true"
            />
          )}

          <div className="flex items-baseline justify-between gap-3">
            <p className="text-xs">
              <span className="text-amber">{a.id}</span>
              <span className="mx-1 text-syntax-punct">·</span>
              <span className="text-fg">{a.description}</span>
            </p>
            {a.date && <span className="text-[10px] text-fg-comment">{a.date}</span>}
          </div>

          {a.reason && (
            <p className="mt-2 text-[11px] leading-relaxed text-fg-dim">
              <span className="text-fg-comment">{t('amendments.reason')}:</span> {a.reason}
            </p>
          )}

          <div className="mt-2 flex flex-wrap gap-2 text-[10px]">
            {a.affectedTasks.length > 0 && (
              <div>
                <span className="text-fg-comment">{t('amendments.affected')}:</span>{' '}
                {a.affectedTasks.map((id) => (
                  <span
                    key={id}
                    className="mx-0.5 rounded-pill border border-state-warn/40 px-1.5 py-0.5 text-state-warn"
                  >
                    {id}
                  </span>
                ))}
              </div>
            )}

            {a.newTasks && a.newTasks.length > 0 && (
              <div>
                <span className="text-fg-comment">{t('amendments.new')}:</span>{' '}
                {a.newTasks.map((id) => (
                  <span
                    key={id}
                    className="mx-0.5 rounded-pill border border-state-ok/40 px-1.5 py-0.5 text-state-ok"
                  >
                    {id}
                  </span>
                ))}
              </div>
            )}

            {a.adr && (
              <div>
                <span className="text-fg-comment">{t('amendments.linkedAdr')}:</span>{' '}
                <span className="text-amber">{a.adr}</span>
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
