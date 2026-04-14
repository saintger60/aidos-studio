import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface CodeStatProps {
  name: string;
  value: ReactNode;
  keyword?: 'const' | 'let' | 'var';
  comment?: string;
  className?: string;
}

/**
 * Renders a metric in code-syntax style:
 *
 *     const skills = 840,379;
 *     // Discover open-source agent skills from GitHub
 */
export function CodeStat({
  name,
  value,
  keyword = 'const',
  comment,
  className,
}: CodeStatProps) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <div className="flex items-baseline gap-2 text-sm leading-tight">
        <span className="text-syntax-keyword">{keyword}</span>
        <span className="text-fg">{name}</span>
        <span className="text-syntax-punct">=</span>
        <span className="text-syntax-number text-2xl font-medium tabular-nums">{value}</span>
        <span className="text-syntax-punct">;</span>
      </div>
      {comment && <p className="text-xs text-syntax-comment">{`// ${comment}`}</p>}
    </div>
  );
}

/**
 * Multi-line JSDoc-style description block.
 */
export function JsDocBlock({ lines, className }: { lines: string[]; className?: string }) {
  return (
    <pre className={cn('whitespace-pre-wrap text-xs leading-relaxed text-syntax-comment', className)}>
      {'/**\n'}
      {lines.map((line, i) => ` * ${line}${i < lines.length - 1 ? '\n' : ''}`).join('')}
      {'\n */'}
    </pre>
  );
}
