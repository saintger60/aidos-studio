import { ReactNode } from 'react';
import { TrafficLights } from './traffic-lights';
import { cn } from '@/lib/utils';

interface WindowFrameProps {
  title?: string;
  meta?: string;
  status?: string;
  statusTone?: 'ok' | 'warn' | 'err' | 'neutral';
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  compact?: boolean;
}

const statusToneClass: Record<NonNullable<WindowFrameProps['statusTone']>, string> = {
  ok: 'text-state-ok',
  warn: 'text-state-warn',
  err: 'text-state-err',
  neutral: 'text-fg-dim',
};

/**
 * Terminal-style window chrome. Wraps any panel in a traffic-light titlebar
 * frame. Default look: warm-black panel, subtle border, amber-hinted meta.
 */
export function WindowFrame({
  title,
  meta,
  status,
  statusTone = 'neutral',
  children,
  className,
  contentClassName,
  compact = false,
}: WindowFrameProps) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-panel border border-border bg-bg-panel shadow-[0_1px_0_0_hsl(var(--border-strong)/0.3)_inset]',
        className
      )}
    >
      <header className="flex items-center gap-3 border-b border-border bg-bg-raised/60 px-4 py-2.5">
        <TrafficLights />
        {title && (
          <span className="truncate text-xs text-fg-dim">
            {title}
            {meta && <span className="ml-2 text-fg-comment">{meta}</span>}
          </span>
        )}
        {status && (
          <span className={cn('ml-auto text-2xs uppercase tracking-wider', statusToneClass[statusTone])}>
            {status}
          </span>
        )}
      </header>
      <div className={cn(compact ? 'p-4' : 'p-6', contentClassName)}>{children}</div>
    </section>
  );
}
