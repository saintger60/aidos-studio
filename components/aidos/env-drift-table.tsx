import type { EnvDrift } from '@/lib/aidos/env-drift';
import type { Translator } from '@/lib/aidos/i18n';
import { cn } from '@/lib/utils';

interface EnvDriftTableProps {
  drift: EnvDrift;
  t: Translator;
}

export function EnvDriftTable({ drift, t }: EnvDriftTableProps) {
  if (!drift.hasExample) {
    return (
      <p className="text-xs text-fg-comment" data-testid="env-drift-no-example">
        {t('envDrift.noExample')}
      </p>
    );
  }

  if (drift.clean) {
    return (
      <div data-testid="env-drift-clean">
        <p className="text-xs text-state-ok">{t('envDrift.allGood')}</p>
        <p className="mt-1 text-[10px] text-fg-comment">
          {drift.required.length} required · {drift.present.length} present
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="env-drift-dirty">
      {drift.missing.length > 0 && (
        <Section
          label={t('envDrift.missing')}
          tone="err"
          count={drift.missing.length}
          items={drift.missing}
        />
      )}
      {drift.extra.length > 0 && (
        <Section
          label={t('envDrift.extra')}
          tone="warn"
          count={drift.extra.length}
          items={drift.extra}
        />
      )}
    </div>
  );
}

function Section({
  label,
  tone,
  count,
  items,
}: {
  label: string;
  tone: 'err' | 'warn';
  count: number;
  items: string[];
}) {
  const toneClass = {
    err: 'border-state-err/40 text-state-err',
    warn: 'border-state-warn/40 text-state-warn',
  }[tone];
  return (
    <div>
      <p className={cn('text-[10px] uppercase tracking-wider', toneClass.split(' ')[1])}>
        {label} ({count})
      </p>
      <ul className="mt-1 flex flex-wrap gap-1.5">
        {items.map((key) => (
          <li
            key={key}
            className={cn(
              'rounded-pill border px-2 py-0.5 text-[10px] font-mono',
              toneClass
            )}
          >
            {key}
          </li>
        ))}
      </ul>
    </div>
  );
}
