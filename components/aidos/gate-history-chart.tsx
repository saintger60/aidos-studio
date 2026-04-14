import type { GateHistory } from '@/lib/aidos/gate-history';
import { cn } from '@/lib/utils';

interface GateHistoryChartProps {
  history: GateHistory;
  width?: number;
  height?: number;
}

/**
 * Sparkline showing gate pass/fail status + duration over time.
 *
 * Visual encoding:
 *   - color: PASS=green, FAIL=red, ERROR=yellow
 *   - height: duration relative to the longest run, with a 30% floor so
 *             every bar stays visible even when one run dominates
 *   - width: equal slot per run, with a 2px gap
 *
 * The earlier version mapped 100% of the chart height to the slowest run,
 * which made every other bar appear identical when many runs took similar
 * time. The 30% floor + linear interpolation keeps short and long runs
 * visually distinguishable.
 */
export function GateHistoryChart({
  history,
  width = 560,
  height = 120,
}: GateHistoryChartProps) {
  if (history.runs.length === 0) {
    return (
      <p className="text-xs text-fg-comment">
        {'// no gate runs yet — trend will appear here after first run'}
      </p>
    );
  }

  const padX = 4;
  const padY = 12;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const durations = history.runs.map((r) => r.durationMs || 0);
  const maxDuration = Math.max(...durations, 1);
  const minDuration = Math.min(...durations);
  const range = maxDuration - minDuration || 1;
  const HEIGHT_FLOOR = 0.3; // 30% — shortest bar is still 30% of the tallest

  const slot = innerW / history.runs.length;
  const barWidth = Math.max(2, slot - 2);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full"
      role="img"
      aria-label={`Gate history · ${history.totalRuns} runs`}
      preserveAspectRatio="none"
    >
      {/* Top dotted gridline for visual reference */}
      <line
        x1={padX}
        x2={width - padX}
        y1={padY}
        y2={padY}
        className="stroke-border"
        strokeDasharray="2 4"
        strokeWidth={1}
      />
      {/* Baseline */}
      <line
        x1={padX}
        x2={width - padX}
        y1={height - padY}
        y2={height - padY}
        className="stroke-border"
        strokeWidth={1}
      />

      {history.runs.map((run, i) => {
        const x = padX + i * slot + (slot - barWidth) / 2;
        // Normalize: 0 = floor (30% height), 1 = full height
        const norm = range > 0 ? (run.durationMs - minDuration) / range : 0.5;
        const filled = HEIGHT_FLOOR + norm * (1 - HEIGHT_FLOOR);
        const h = Math.max(3, Math.round(innerH * filled));
        const y = height - padY - h;
        const colorClass = {
          PASS: 'fill-state-ok',
          FAIL: 'fill-state-err',
          ERROR: 'fill-state-warn',
        }[run.result];
        const tooltip =
          `${run.result} · ${run.mode} · ${(run.durationMs / 1000).toFixed(1)}s` +
          (run.timestamp ? ` · ${new Date(run.timestamp).toLocaleString()}` : '');
        return (
          <rect
            key={`${run.timestamp}-${i}`}
            x={x}
            y={y}
            width={barWidth}
            height={h}
            className={cn(colorClass)}
            rx={1.5}
            opacity={0.85}
          >
            <title>{tooltip}</title>
          </rect>
        );
      })}
    </svg>
  );
}
