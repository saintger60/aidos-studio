import type { LastViolations, Severity } from '@/lib/aidos/violations';
import type { Translator } from '@/lib/aidos/i18n';
import { cn } from '@/lib/utils';

interface ViolationHeatmapProps {
  data: LastViolations;
  t: Translator;
  maxRows?: number;
}

const SEV_TONE_BG: Record<Exclude<Severity, 'unknown'>, string> = {
  critical: 'bg-state-err/60',
  major: 'bg-state-warn/60',
  minor: 'bg-fg-comment/50',
};

const SEV_TONE_TEXT: Record<Exclude<Severity, 'unknown'>, string> = {
  critical: 'text-state-err',
  major: 'text-state-warn',
  minor: 'text-fg-dim',
};

/**
 * Per-file violation heatmap — groups the last-violations list by file and
 * renders one row per file with a bar per severity tier. Count encodes bar
 * width (relative to the hottest file). Top-N shown; rest collapses to a
 * "+N more" row.
 */
export function ViolationHeatmap({ data, t, maxRows = 15 }: ViolationHeatmapProps) {
  if (data.totalCount === 0) {
    return <p className="text-xs text-fg-comment">{t('heatmap.empty')}</p>;
  }

  // Group by file, counting per severity
  const byFile = new Map<string, { critical: number; major: number; minor: number; total: number }>();
  for (const v of data.violations) {
    const entry =
      byFile.get(v.file) ?? { critical: 0, major: 0, minor: 0, total: 0 };
    if (v.severity === 'critical') entry.critical++;
    else if (v.severity === 'major') entry.major++;
    else if (v.severity === 'minor') entry.minor++;
    entry.total++;
    byFile.set(v.file, entry);
  }

  const rows = Array.from(byFile.entries())
    .map(([file, counts]) => ({ file, ...counts }))
    .sort((a, b) => {
      // Sort by critical desc, then major desc, then total desc
      if (b.critical !== a.critical) return b.critical - a.critical;
      if (b.major !== a.major) return b.major - a.major;
      return b.total - a.total;
    });

  const max = rows[0]?.total ?? 1;
  const shown = rows.slice(0, maxRows);
  const more = rows.length - shown.length;

  return (
    <div data-testid="violation-heatmap">
      <ul className="space-y-1.5">
        {shown.map((row) => (
          <li key={row.file} className="flex items-center gap-3 text-[11px]">
            <span className="w-[40%] min-w-0 truncate text-fg" title={row.file}>
              {row.file}
            </span>
            <div className="flex flex-1 items-center gap-1">
              <Bar count={row.critical} max={max} severity="critical" />
              <Bar count={row.major} max={max} severity="major" />
              <Bar count={row.minor} max={max} severity="minor" />
            </div>
            <span className="w-10 shrink-0 text-right tabular-nums text-fg-dim">
              {row.total}
            </span>
          </li>
        ))}
      </ul>
      {more > 0 && (
        <p className="mt-2 text-[10px] text-fg-comment">
          {`// + ${more} more file${more === 1 ? '' : 's'}`}
        </p>
      )}
    </div>
  );
}

function Bar({
  count,
  max,
  severity,
}: {
  count: number;
  max: number;
  severity: 'critical' | 'major' | 'minor';
}) {
  if (count === 0) {
    return <span className="h-[6px] flex-1 rounded-pill bg-border/40" />;
  }
  const pct = Math.max((count / max) * 100, 6);
  return (
    <span className="relative h-[6px] flex-1 rounded-pill bg-border/40">
      <span
        className={cn('absolute inset-y-0 left-0 rounded-pill', SEV_TONE_BG[severity])}
        style={{ width: `${pct}%` }}
      />
      <span
        className={cn(
          'absolute -top-[18px] right-0 text-[9px] tabular-nums',
          SEV_TONE_TEXT[severity]
        )}
      >
        {count}
      </span>
    </span>
  );
}
