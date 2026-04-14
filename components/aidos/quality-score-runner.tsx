'use client';

import { useState } from 'react';
import { ActionButton, type ActionResult } from './action-button';
import { cn } from '@/lib/utils';

interface QualityScoreRunnerProps {
  labels: {
    run: string;
    running: string;
  };
}

/**
 * Wraps the quality-score action button so clicking "calculate score"
 * posts to /api/aidos/actions/quality-score and shows a quick status
 * underneath. A "[ reload ]" link appears on success so the user can
 * refresh the server-rendered gauge (client state survives, parent
 * gauge is server component).
 */
export function QualityScoreRunner({ labels }: QualityScoreRunnerProps) {
  const [result, setResult] = useState<ActionResult | null>(null);

  function handleResult(res: ActionResult) {
    setResult(res);
  }

  return (
    <div>
      <ActionButton
        endpoint="/api/aidos/actions/quality-score"
        label={labels.run}
        runningLabel={labels.running}
        tone="amber"
        onResult={handleResult}
      />
      {result && (
        <div
          className={cn(
            'mt-3 rounded-panel border p-3 text-xs',
            result.ok ? 'border-state-ok/40 bg-state-ok/5' : 'border-state-err/40 bg-state-err/5'
          )}
          data-testid="quality-score-result"
        >
          {result.ok ? (
            <div>
              <p className="text-state-ok">
                ✓ score:{' '}
                <span className="text-amber-bright">
                  {(result.body as { score?: number })?.score ?? '?'}/100
                </span>
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-2 rounded-pill border border-border px-3 py-1 text-[11px] text-fg-dim hover:border-border-strong hover:text-fg"
              >
                [ reload to update gauge ]
              </button>
            </div>
          ) : (
            <p className="text-state-err">
              ✗{' '}
              {result.error ??
                (typeof result.body === 'object' && result.body && 'error' in result.body
                  ? String((result.body as { error: unknown }).error)
                  : `HTTP ${result.status}`)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
