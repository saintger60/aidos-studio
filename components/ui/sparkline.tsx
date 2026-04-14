import { cn } from '@/lib/utils';

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  className?: string;
  strokeClassName?: string;
  fillClassName?: string;
  showAxis?: boolean;
  xLabels?: string[];
  yLabels?: string[];
}

/**
 * Minimal SVG area chart — zero dependencies, amber-tinted.
 * Used in the dashboard hero as "trend-analytics.tsx" window content.
 */
export function Sparkline({
  data,
  width = 560,
  height = 200,
  className,
  strokeClassName = 'stroke-amber',
  fillClassName = 'fill-amber/15',
  showAxis = true,
  xLabels,
  yLabels,
}: SparklineProps) {
  if (data.length < 2) return null;

  const padX = showAxis ? 36 : 4;
  const padY = 16;
  const innerW = width - padX - 8;
  const innerH = height - padY * 2;

  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  const points = data.map((v, i) => {
    const x = padX + (i / (data.length - 1)) * innerW;
    const y = padY + (1 - (v - min) / range) * innerH;
    return [x, y] as const;
  });

  const linePath = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${points[points.length - 1][0].toFixed(1)},${height - padY} L${points[0][0].toFixed(1)},${height - padY} Z`;

  const gridYs = [0.25, 0.5, 0.75].map((t) => padY + t * innerH);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn('w-full', className)}
      preserveAspectRatio="none"
      role="img"
      aria-label="Trend chart"
    >
      {showAxis &&
        gridYs.map((y, i) => (
          <line
            key={i}
            x1={padX}
            x2={width - 8}
            y1={y}
            y2={y}
            className="stroke-border/60"
            strokeDasharray="2 4"
            strokeWidth={1}
          />
        ))}
      <path d={areaPath} className={fillClassName} />
      <path d={linePath} className={cn(strokeClassName, 'fill-none')} strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />
      {showAxis && yLabels && (
        <g className="text-[9px] fill-fg-comment font-mono">
          {yLabels.map((label, i) => (
            <text key={label} x={4} y={padY + (i / (yLabels.length - 1)) * innerH + 3}>
              {label}
            </text>
          ))}
        </g>
      )}
      {showAxis && xLabels && (
        <g className="text-[9px] fill-fg-comment font-mono">
          {xLabels.map((label, i) => (
            <text
              key={`${label}-${i}`}
              x={padX + (i / (xLabels.length - 1)) * innerW}
              y={height - 2}
              textAnchor={i === 0 ? 'start' : i === xLabels.length - 1 ? 'end' : 'middle'}
            >
              {label}
            </text>
          ))}
        </g>
      )}
    </svg>
  );
}
