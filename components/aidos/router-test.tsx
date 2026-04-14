'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

export interface RouterTestLabels {
  title: string;
  subtitle: string;
  placeholder: string;
  submit: string;
  running: string;
  noMatches: string;
  tokensLabel: string;
  matchesLabel: string;
  validation: string;
}

interface RouterTestProps {
  labels: RouterTestLabels;
}

interface RouterMatch {
  id: string;
  score: number;
  domains?: string[];
  taskTypes?: string[];
  reason?: string;
}

interface RouterResult {
  ok: boolean;
  task?: string;
  tokens?: string[];
  expanded?: string[];
  matches?: RouterMatch[];
  error?: string;
}

/**
 * Interactive tester for ~/devos/cli/router.mjs. Type a task, hit submit,
 * see which protocols the router picks + how it tokenized the input.
 * Matches the hook's real behavior so "why didn't protocol X match?" can
 * be debugged without leaving the panel.
 */
export function RouterTest({ labels }: RouterTestProps) {
  const [task, setTask] = useState('');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<RouterResult | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setValidationError(null);
    if (task.trim().length < 4) {
      setValidationError(labels.validation);
      return;
    }
    setPending(true);
    setResult(null);
    try {
      const res = await fetch('/api/aidos/actions/router-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: task.trim(), k: 5 }),
      });
      const body = (await res.json().catch(() => null)) as RouterResult | null;
      if (!res.ok || !body?.ok) {
        setResult({
          ok: false,
          error:
            body?.error ?? `HTTP ${res.status}`,
        });
        return;
      }
      setResult(body);
    } catch (err) {
      setResult({
        ok: false,
        error: err instanceof Error ? err.message : 'network error',
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div data-testid="router-test">
      <p className="text-[11px] text-fg-comment">{labels.subtitle}</p>

      <form onSubmit={onSubmit} className="mt-3 space-y-3">
        <textarea
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder={labels.placeholder}
          rows={3}
          maxLength={500}
          className="w-full rounded-panel border border-border bg-bg px-3 py-2 text-xs text-fg placeholder:text-fg-comment focus:border-amber focus:outline-none"
          data-testid="router-test-input"
        />
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="rounded-pill border border-amber/60 bg-amber/10 px-4 py-1.5 text-xs text-amber-bright transition-colors hover:bg-amber/20 disabled:opacity-60"
            data-testid="router-test-submit"
          >
            {pending ? `[ ${labels.running} ]` : labels.submit}
          </button>
          {validationError && (
            <span className="text-[11px] text-state-err" data-testid="router-test-validation">
              ✗ {validationError}
            </span>
          )}
        </div>
      </form>

      {result && !result.ok && (
        <div
          className="mt-4 rounded-panel border border-state-err/40 bg-state-err/5 p-3 text-xs text-state-err"
          data-testid="router-test-error"
        >
          ✗ {result.error}
        </div>
      )}

      {result?.ok && (
        <div className="mt-4 space-y-3" data-testid="router-test-result">
          {(result.expanded?.length ?? 0) > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-fg-comment">
                {labels.tokensLabel}
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                {result.expanded!.map((tok) => (
                  <span
                    key={tok}
                    className="rounded-pill border border-border px-1.5 text-[10px] text-fg-dim"
                  >
                    {tok}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-[10px] uppercase tracking-wider text-fg-comment">
              {labels.matchesLabel}
            </p>
            {(result.matches?.length ?? 0) === 0 ? (
              <p className="mt-1 text-[11px] text-fg-comment">{labels.noMatches}</p>
            ) : (
              <ul className="mt-1 space-y-1.5">
                {result.matches!.map((m, i) => (
                  <li
                    key={m.id}
                    className="flex items-baseline gap-3 text-xs"
                    data-testid={`router-test-match-${m.id}`}
                  >
                    <span className={cn(
                      'w-5 shrink-0 text-right text-[10px]',
                      i === 0 ? 'text-amber' : 'text-fg-comment'
                    )}>
                      #{i + 1}
                    </span>
                    <span className="text-amber-bright">{m.id}</span>
                    <span className="text-fg-comment">score={m.score}</span>
                    {m.domains && m.domains.length > 0 && (
                      <span className="text-fg-dim">({m.domains.join(', ')})</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
