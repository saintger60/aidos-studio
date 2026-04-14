'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

interface ActionButtonProps {
  endpoint: string; // e.g. "/api/aidos/actions/run-gate"
  label: string;
  runningLabel?: string;
  body?: Record<string, unknown>;
  tone?: 'amber' | 'neutral' | 'danger';
  onResult?: (result: ActionResult) => void;
  disabled?: boolean;
}

export interface ActionResult {
  ok: boolean;
  status: number;
  body: unknown;
  error?: string;
}

const TONE_CLASS = {
  amber: 'border-amber/60 bg-amber/10 text-amber-bright hover:bg-amber/20',
  neutral: 'border-border text-fg-dim hover:border-border-strong hover:text-fg',
  danger: 'border-state-err/60 bg-state-err/10 text-state-err hover:bg-state-err/20',
} as const;

/**
 * Generic client button that POSTs to an AIDOS action endpoint.
 *
 * Shows a spinner while the request is in-flight. After completion,
 * fires `onResult` so the parent can display the response. The parent
 * is responsible for calling router.refresh() if it wants fresh
 * server-rendered data — mixing that into this component led to a race
 * where the result state commit was wiped by the RSC re-render.
 */
export function ActionButton({
  endpoint,
  label,
  runningLabel = 'running…',
  body,
  tone = 'amber',
  onResult,
  disabled = false,
}: ActionButtonProps) {
  const [pending, setPending] = useState(false);

  async function run() {
    if (pending || disabled) return;
    setPending(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body ?? {}),
      });
      const parsedBody = await res.json().catch(() => null);
      onResult?.({ ok: res.ok, status: res.status, body: parsedBody });
    } catch (err) {
      onResult?.({
        ok: false,
        status: 0,
        body: null,
        error: err instanceof Error ? err.message : 'Network error',
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={run}
      disabled={disabled || pending}
      aria-busy={pending}
      className={cn(
        'rounded-pill border px-4 py-1.5 text-xs transition-colors disabled:opacity-60',
        TONE_CLASS[tone]
      )}
    >
      {pending ? `[ ${runningLabel} ]` : label}
    </button>
  );
}
