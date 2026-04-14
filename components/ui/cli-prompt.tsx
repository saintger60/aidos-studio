import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface CliPromptProps {
  symbol?: string;
  children: ReactNode;
  className?: string;
  blink?: boolean;
  tone?: 'amber' | 'fg' | 'dim';
}

const toneClass = {
  amber: 'text-amber-bright',
  fg: 'text-fg',
  dim: 'text-fg-dim',
} as const;

/**
 * CLI prompt with leading `>` / `$` / `#` glyph and optional blinking cursor.
 * Use for section headers ("> Browse Projects") or empty search boxes.
 */
export function CliPrompt({
  symbol = '>',
  children,
  className,
  blink = false,
  tone = 'fg',
}: CliPromptProps) {
  return (
    <span className={cn('inline-flex items-baseline gap-2', className)}>
      <span className="text-amber select-none">{symbol}</span>
      <span className={cn(toneClass[tone], blink && 'cursor-blink')}>{children}</span>
    </span>
  );
}
