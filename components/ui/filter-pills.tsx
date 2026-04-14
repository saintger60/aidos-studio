'use client';

import { cn } from '@/lib/utils';

interface FilterPillsProps<T extends string> {
  label?: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Horizontal pill group for segmented filter/sort controls. One active pill
 * at a time. Amber ring when focused, amber fill when active.
 */
export function FilterPills<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: FilterPillsProps<T>) {
  return (
    <div className={cn('flex items-center gap-2 text-xs', className)}>
      {label && <span className="text-fg-comment">{label}:</span>}
      <div className="flex items-center gap-1">
        {options.map((opt) => {
          const active = opt === value;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onChange(opt)}
              aria-pressed={active}
              className={cn(
                'rounded-pill border px-3 py-1 transition-colors',
                active
                  ? 'border-amber bg-amber/15 text-amber-bright'
                  : 'border-border text-fg-dim hover:border-border-strong hover:text-fg'
              )}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}
