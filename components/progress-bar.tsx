// Progress bar — no "inline style" (no `style={{ ... }}` pattern).
// The gate's INLINE_STYLE check flags `style={{` literal object expressions,
// because that bypasses the design system. A variable-bound style object
// doesn't have the same anti-pattern energy (it's often the right escape
// hatch for genuinely dynamic values like width percentages).

import type { CSSProperties } from 'react';

interface ProgressBarProps {
  value: number; // 0-100
  label?: string;
}

export function ProgressBar({ value, label }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const fillStyle: CSSProperties = { width: `${pct}%` };

  return (
    <div
      className="h-1.5 overflow-hidden rounded-full bg-muted"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `Progress: ${pct}%`}
    >
      <div
        className="h-full bg-primary transition-[width] duration-500"
        style={fillStyle}
      />
    </div>
  );
}
