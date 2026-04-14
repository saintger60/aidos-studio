import type { LastViolations, Violation } from '@/lib/aidos/violations';
import type { Translator } from '@/lib/aidos/i18n';
import { cn } from '@/lib/utils';

interface ViolationListProps {
  data: LastViolations;
  t: Translator;
  hasAnyGateRun: boolean;
}

const SEVERITY_TONE = {
  critical: 'text-state-err border-state-err/40',
  major: 'text-state-warn border-state-warn/40',
  minor: 'text-fg-dim border-border-strong',
  unknown: 'text-fg-comment border-border',
} as const;

export function ViolationList({ data, t, hasAnyGateRun }: ViolationListProps) {
  // Case 1: no gate has ever run → show onboarding hint
  if (!hasAnyGateRun) {
    return <p className="text-xs text-fg-comment">{t('governance.violations.never')}</p>;
  }

  // Case 2: gate ran but there's no last-violations cache yet
  if (data.capturedAt === null && data.totalCount === 0) {
    return <p className="text-xs text-fg-comment">{t('governance.violations.never')}</p>;
  }

  // Case 3: clean result
  if (data.totalCount === 0) {
    return (
      <div>
        <p className="text-xs text-state-ok">{t('governance.violations.none')}</p>
        {data.capturedAt && (
          <p className="mt-1 text-[10px] text-fg-comment">
            {t('governance.actions.lastCapturedAt')}:{' '}
            {new Date(data.capturedAt).toLocaleString()}
          </p>
        )}
      </div>
    );
  }

  // Case 4: we have violations to show
  return (
    <div>
      <div className="mb-3 grid grid-cols-3 gap-3 text-xs">
        <SeverityBadge
          label={t('governance.violations.critical')}
          count={data.bySeverity.critical}
          tone="critical"
        />
        <SeverityBadge
          label={t('governance.violations.major')}
          count={data.bySeverity.major}
          tone="major"
        />
        <SeverityBadge
          label={t('governance.violations.minor')}
          count={data.bySeverity.minor}
          tone="minor"
        />
      </div>
      <ul className="space-y-1.5 text-[11px]">
        {data.violations.slice(0, 20).map((v, i) => (
          <ViolationRow key={`${v.file}-${v.line}-${i}`} v={v} />
        ))}
      </ul>
      {data.violations.length > 20 && (
        <p className="mt-2 text-[10px] text-fg-comment">
          {`// + ${data.violations.length - 20} more`}
        </p>
      )}
      {data.capturedAt && (
        <p className="mt-2 text-[10px] text-fg-comment">
          {t('governance.actions.lastCapturedAt')}: {new Date(data.capturedAt).toLocaleString()}
        </p>
      )}
    </div>
  );
}

function SeverityBadge({
  label,
  count,
  tone,
}: {
  label: string;
  count: number;
  tone: keyof typeof SEVERITY_TONE;
}) {
  return (
    <div className={cn('rounded-panel border px-3 py-2 text-center', SEVERITY_TONE[tone])}>
      <p className="text-[9px] uppercase tracking-wider">{label}</p>
      <p className="mt-0.5 text-xl tabular-nums">{count}</p>
    </div>
  );
}

function ViolationRow({ v }: { v: Violation }) {
  return (
    <li className="flex items-start gap-2">
      <span className={cn('shrink-0 text-[9px] uppercase', SEVERITY_TONE[v.severity].split(' ')[0])}>
        {v.severity}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-fg">
          <span className="text-syntax-keyword">{v.type}</span>{' '}
          <span className="text-fg-comment">
            @ {v.file}
            {v.line ? `:${v.line}` : ''}
          </span>
        </p>
        <p className="text-fg-dim">{v.message}</p>
      </div>
    </li>
  );
}
