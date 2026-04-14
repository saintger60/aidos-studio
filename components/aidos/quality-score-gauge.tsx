import type { LastQualityScore } from '@/lib/aidos/quality-score';
import { gradeForScore } from '@/lib/aidos/quality-score';
import type { Translator } from '@/lib/aidos/i18n';
import { relativeTime } from '@/lib/aidos/relative-time';
import { cn } from '@/lib/utils';

interface QualityScoreGaugeProps {
  data: LastQualityScore;
  t: Translator;
}

/**
 * Circular SVG gauge showing 0..100 quality score. Zero dependencies.
 * Stroke color is grade-tinted: green A, amber B/C, red D/F.
 * Uses `strokeDasharray` on an arc to encode the percentage.
 */
export function QualityScoreGauge({ data, t }: QualityScoreGaugeProps) {
  const hasScore = data.score !== null;
  const score = data.score ?? 0;
  const grade = gradeForScore(data.score);

  // Circle geometry
  const size = 160;
  const radius = 62;
  const stroke = 10;
  const circumference = 2 * Math.PI * radius;
  const offset = hasScore ? circumference * (1 - score / 100) : circumference;

  const gradeColor = {
    A: 'stroke-state-ok text-state-ok',
    B: 'stroke-amber text-amber',
    C: 'stroke-amber text-amber',
    D: 'stroke-state-warn text-state-warn',
    F: 'stroke-state-err text-state-err',
  }[grade ?? 'F'];

  return (
    <div className="flex flex-col items-center md:flex-row md:items-start md:gap-6">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={hasScore ? `Quality score ${score}/100` : 'Quality score not measured'}
      >
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-border"
        />
        {/* Foreground arc — rotated so it starts from 12 o'clock */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className={cn(hasScore ? gradeColor.split(' ')[0] : 'stroke-fg-comment')}
        />
        {/* Center label */}
        <text
          x="50%"
          y="50%"
          dominantBaseline="middle"
          textAnchor="middle"
          className={cn('fill-fg font-mono', hasScore ? 'text-3xl' : 'text-xs')}
          fontSize={hasScore ? '28' : '12'}
        >
          {hasScore ? `${score}` : '—'}
        </text>
        {hasScore && (
          <text
            x="50%"
            y="66%"
            textAnchor="middle"
            className="fill-fg-comment font-mono"
            fontSize="10"
          >
            / 100
          </text>
        )}
      </svg>

      <div className="mt-3 flex-1 md:mt-0" data-testid="quality-score-meta">
        {hasScore && grade ? (
          <>
            <p className={cn('text-sm font-medium', gradeColor.split(' ')[1])}>
              {t(`quality.grade.${grade}` as const)}
            </p>
            {data.capturedAt && (
              <p className="mt-0.5 text-[10px] text-fg-comment">
                {relativeTime(data.capturedAt, t)}
              </p>
            )}

            {data.categories.length > 0 && (
              <div className="mt-4">
                <p className="text-[10px] uppercase tracking-wider text-fg-comment">
                  {t('quality.categories')}
                </p>
                <ul className="mt-2 space-y-1.5 text-xs">
                  {data.categories.map((c) => (
                    <li key={c.name} className="flex items-center gap-2">
                      <span className="w-28 shrink-0 truncate text-fg-dim">{c.name}</span>
                      <div className="relative h-3 flex-1 overflow-hidden rounded-pill bg-border">
                        <div
                          className={cn('h-full', c.pct >= 75 ? 'bg-state-ok' : c.pct >= 50 ? 'bg-amber' : 'bg-state-err')}
                          style={{ width: `${c.pct}%` }}
                        />
                      </div>
                      <span className="w-10 shrink-0 text-right text-[10px] text-fg-dim tabular-nums">
                        {c.pct}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <p className="text-xs text-fg-comment">{t('quality.neverRun')}</p>
        )}
      </div>
    </div>
  );
}
