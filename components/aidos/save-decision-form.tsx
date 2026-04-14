'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

interface SaveDecisionFormProps {
  labels: {
    decisionLabel: string;
    decisionPlaceholder: string;
    rationaleLabel: string;
    rationalePlaceholder: string;
    submit: string;
    saving: string;
    success: string; // expects {id}
    validation: string;
  };
}

/**
 * Inline form for saving a quick ADR. Posts to /api/aidos/actions/save-decision
 * and displays the new ADR id on success. Intentionally minimal — no drafts,
 * no WYSIWYG, just two fields and a submit button.
 */
export function SaveDecisionForm({ labels }: SaveDecisionFormProps) {
  const [decision, setDecision] = useState('');
  const [rationale, setRationale] = useState('');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<
    | { type: 'success'; id: string }
    | { type: 'error'; message: string }
    | null
  >(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);

    if (!decision.trim() || !rationale.trim()) {
      setResult({ type: 'error', message: labels.validation });
      return;
    }

    setPending(true);
    try {
      const res = await fetch('/api/aidos/actions/save-decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: decision.trim(), rationale: rationale.trim() }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.ok) {
        setResult({
          type: 'error',
          message:
            (body && typeof body.error === 'string' && body.error) ||
            `HTTP ${res.status}`,
        });
        return;
      }
      setResult({ type: 'success', id: body.id });
      setDecision('');
      setRationale('');
    } catch (err) {
      setResult({
        type: 'error',
        message: err instanceof Error ? err.message : 'Network error',
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3" data-testid="save-decision-form">
      <div>
        <label className="block text-[10px] uppercase tracking-wider text-fg-comment">
          {labels.decisionLabel}
        </label>
        <input
          type="text"
          value={decision}
          onChange={(e) => setDecision(e.target.value)}
          placeholder={labels.decisionPlaceholder}
          maxLength={240}
          className="mt-1 w-full rounded-panel border border-border bg-bg px-3 py-2 text-xs text-fg placeholder:text-fg-comment focus:border-amber focus:outline-none"
          data-testid="save-decision-decision-input"
        />
      </div>
      <div>
        <label className="block text-[10px] uppercase tracking-wider text-fg-comment">
          {labels.rationaleLabel}
        </label>
        <textarea
          value={rationale}
          onChange={(e) => setRationale(e.target.value)}
          placeholder={labels.rationalePlaceholder}
          maxLength={4000}
          rows={4}
          className="mt-1 w-full rounded-panel border border-border bg-bg px-3 py-2 text-xs text-fg placeholder:text-fg-comment focus:border-amber focus:outline-none"
          data-testid="save-decision-rationale-input"
        />
      </div>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className={cn(
            'rounded-pill border border-amber/60 bg-amber/10 px-4 py-1.5 text-xs text-amber-bright transition-colors hover:bg-amber/20 disabled:opacity-60'
          )}
          data-testid="save-decision-submit"
        >
          {pending ? `[ ${labels.saving} ]` : labels.submit}
        </button>
        {result?.type === 'success' && (
          <p className="text-xs text-state-ok" data-testid="save-decision-success">
            ✓ {labels.success.replace('{id}', result.id)}
          </p>
        )}
        {result?.type === 'error' && (
          <p className="text-xs text-state-err" data-testid="save-decision-error">
            ✗ {result.message}
          </p>
        )}
      </div>
    </form>
  );
}
