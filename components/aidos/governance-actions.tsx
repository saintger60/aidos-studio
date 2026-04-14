'use client';

import { useState } from 'react';
import { ActionButton, type ActionResult } from './action-button';
import { cn } from '@/lib/utils';

interface GovernanceActionsProps {
  labels: {
    runGate: string;
    runDoctor: string;
    scanSecrets: string;
    running: string;
  };
}

interface GateResponse {
  ok: boolean;
  result?: 'PASS' | 'FAIL' | 'ERROR';
  violationCount?: number;
  durationMs?: number;
  mode?: string;
  message?: string;
  error?: string;
}

interface DoctorResponse {
  ok: boolean;
  checks?: Array<{ name: string; status: 'ok' | 'warn' | 'fail'; detail?: string }>;
  error?: string;
}

/**
 * Client shell that renders the 3 governance action buttons + a result
 * panel underneath. Each action's response is shown inline so the user
 * gets feedback without a full page reload (router.refresh pulls updated
 * server data for the charts above).
 */
export function GovernanceActions({ labels }: GovernanceActionsProps) {
  const [lastRun, setLastRun] = useState<string | null>(null);
  const [lastResponse, setLastResponse] = useState<ActionResult | null>(null);

  // Note: we deliberately do NOT auto-refresh after an action. router.refresh()
  // tears down client state in Next 14 because our layout is force-dynamic,
  // which would wipe the result panel the user just clicked for. Instead the
  // result panel shows a manual "reload" hint so the user pulls fresh charts
  // when they're ready. See Faz 1 notes.

  function handleResult(source: string) {
    return (res: ActionResult) => {
      setLastRun(source);
      setLastResponse(res);
    };
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton
          endpoint="/api/aidos/actions/run-gate"
          label={labels.runGate}
          runningLabel={labels.running}
          tone="amber"
          onResult={handleResult('gate')}
        />
        <ActionButton
          endpoint="/api/aidos/actions/run-doctor"
          label={labels.runDoctor}
          runningLabel={labels.running}
          tone="neutral"
          onResult={handleResult('doctor')}
        />
        <ActionButton
          endpoint="/api/aidos/actions/scan-secrets"
          label={labels.scanSecrets}
          runningLabel={labels.running}
          tone="neutral"
          onResult={handleResult('secrets')}
        />
      </div>

      {lastResponse && (
        <div
          className={cn(
            'mt-4 rounded-panel border p-4 text-xs',
            lastResponse.ok
              ? 'border-state-ok/40 bg-state-ok/5'
              : 'border-state-err/40 bg-state-err/5'
          )}
          role="status"
          aria-live="polite"
          data-testid="action-result"
        >
          <ResultRenderer source={lastRun} result={lastResponse} />
          {lastResponse.ok && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 rounded-pill border border-border px-3 py-1 text-[11px] text-fg-dim hover:border-border-strong hover:text-fg"
            >
              [ reload to update charts ]
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ResultRenderer({ source, result }: { source: string | null; result: ActionResult }) {
  if (!result.ok) {
    return (
      <div className="text-state-err">
        <p className="font-medium">✗ {source} failed</p>
        <p className="mt-1 text-fg-dim">
          {result.error ?? (typeof result.body === 'object' && result.body && 'error' in result.body
            ? String((result.body as { error: unknown }).error)
            : `HTTP ${result.status}`)}
        </p>
      </div>
    );
  }

  if (source === 'gate') {
    const body = result.body as GateResponse | null;
    if (!body) return <p>✓ gate done</p>;
    const tone = body.result === 'PASS'
      ? 'text-state-ok'
      : body.result === 'FAIL'
        ? 'text-state-err'
        : 'text-state-warn';
    return (
      <div>
        <p className={cn('font-medium', tone)}>
          {body.result === 'PASS' ? '✓' : '✗'} gate {body.result ?? 'done'}
          {typeof body.durationMs === 'number' && (
            <span className="ml-2 text-fg-dim">
              {(body.durationMs / 1000).toFixed(1)}s · {body.mode}
            </span>
          )}
        </p>
        {typeof body.violationCount === 'number' && (
          <p className="mt-1 text-fg-dim">
            {body.violationCount} violation{body.violationCount === 1 ? '' : 's'} captured to .aidos/last-violations.json
          </p>
        )}
      </div>
    );
  }

  if (source === 'doctor') {
    const body = result.body as DoctorResponse | null;
    if (!body?.checks) return <p>✓ doctor done</p>;
    const fails = body.checks.filter((c) => c.status === 'fail').length;
    const warns = body.checks.filter((c) => c.status === 'warn').length;
    return (
      <div>
        <p className={fails > 0 ? 'text-state-err' : 'text-state-ok'}>
          doctor · {body.checks.length} checks · {fails} fail · {warns} warn
        </p>
        <ul className="mt-2 space-y-0.5 text-[11px] text-fg-dim">
          {body.checks.slice(0, 10).map((c, i) => (
            <li key={i}>
              {c.status === 'ok' ? '✓' : c.status === 'warn' ? '⚠' : '✗'} {c.name}
              {c.detail && <span className="ml-2 text-fg-comment">// {c.detail}</span>}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <pre className="whitespace-pre-wrap text-fg-dim">
      {JSON.stringify(result.body, null, 2)}
    </pre>
  );
}
