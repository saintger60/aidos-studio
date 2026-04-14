'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export interface FileSizeLimitsLabels {
  subtitle: string;
  emptyState: string;
  saveButton: string;
  saving: string;
  savedAt: string;
  resetChanges: string;
  saveError: string;
}

interface FileSizeLimitsProps {
  initial: Record<string, number>;
  labels: FileSizeLimitsLabels;
}

const MIN = 50;
const MAX = 2000;

/**
 * Per-layer file size limit sliders. The user drags a slider for each
 * layer (ui, domain, etc), hits save, and we PATCH the project's
 * aidos.config.json — preserving every other config field.
 *
 * The component is self-contained: own state, own save button, own
 * status display. It does NOT live inside the SettingsForm save bar
 * because file-size limits target a different file (aidos.config.json
 * vs .aidos/settings.json).
 */
export function FileSizeLimits({ initial, labels }: FileSizeLimitsProps) {
  // `baseline` is the last-saved-to-disk state. `limits` is the live
  // in-memory edit. dirty = any diff between the two. On save we copy
  // limits into baseline so dirty resets to false.
  const [baseline, setBaseline] = useState<Record<string, number>>(initial);
  const [limits, setLimits] = useState<Record<string, number>>(initial);
  const [pending, setPending] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // If the parent re-renders with new initial values (e.g. after a reset),
  // sync both baseline and live state. Compare by serialization to avoid
  // an infinite useEffect loop.
  const initialKey = JSON.stringify(initial);
  useEffect(() => {
    setBaseline(initial);
    setLimits(initial);
    setSavedAt(null);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialKey]);

  const dirty = JSON.stringify(limits) !== JSON.stringify(baseline);

  function setLimit(layer: string, value: number) {
    const clamped = Math.max(MIN, Math.min(MAX, value));
    setLimits((prev) => ({ ...prev, [layer]: clamped }));
    setError(null);
  }

  function reset() {
    setLimits(baseline);
    setError(null);
  }

  async function save() {
    if (pending || !dirty) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch('/api/aidos/config/file-size-limits', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileSizeLimits: limits }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.ok) {
        setError(
          (body && typeof body.error === 'string' && body.error) ||
            `${labels.saveError} (HTTP ${res.status})`
        );
        return;
      }
      // Snapshot current edit as the new baseline so dirty resets to false
      setBaseline({ ...limits });
      setSavedAt(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err instanceof Error ? err.message : labels.saveError);
    } finally {
      setPending(false);
    }
  }

  const layerEntries = Object.entries(limits).sort(([a], [b]) => a.localeCompare(b));

  if (layerEntries.length === 0) {
    return (
      <p className="text-xs text-fg-comment" data-testid="file-size-limits-empty">
        {labels.emptyState}
      </p>
    );
  }

  return (
    <div data-testid="file-size-limits">
      <p className="text-[11px] text-fg-comment">{labels.subtitle}</p>

      <ul className="mt-3 space-y-3">
        {layerEntries.map(([layer, value]) => (
          <li key={layer} className="flex items-center gap-3" data-testid={`layer-${layer}`}>
            <span className="w-28 shrink-0 truncate text-xs text-fg">{layer}</span>
            <input
              type="range"
              min={MIN}
              max={MAX}
              step={10}
              value={value}
              onChange={(e) => setLimit(layer, parseInt(e.target.value, 10))}
              className="flex-1 accent-amber"
              data-testid={`slider-${layer}`}
              aria-label={`${layer} file size limit`}
            />
            <input
              type="number"
              min={MIN}
              max={MAX}
              step={10}
              value={value}
              onChange={(e) => setLimit(layer, parseInt(e.target.value, 10) || MIN)}
              className="w-16 rounded-panel border border-border bg-bg px-2 py-1 text-right text-xs text-fg tabular-nums focus:border-amber focus:outline-none"
              data-testid={`number-${layer}`}
            />
            <span className="w-12 shrink-0 text-[10px] text-fg-comment">lines</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center gap-3 border-t border-border pt-3">
        {dirty && (
          <button
            type="button"
            onClick={reset}
            className="rounded-pill border border-border px-3 py-1 text-[11px] text-fg-dim hover:border-border-strong hover:text-fg"
            data-testid="file-size-limits-reset"
          >
            [ {labels.resetChanges} ]
          </button>
        )}
        <button
          type="button"
          onClick={save}
          disabled={!dirty || pending}
          className={cn(
            'rounded-pill border px-4 py-1.5 text-xs transition-colors',
            dirty && !pending
              ? 'border-amber bg-amber/15 text-amber-bright hover:bg-amber/25'
              : 'border-border text-fg-comment'
          )}
          data-testid="file-size-limits-save"
        >
          {pending ? `[ ${labels.saving} ]` : labels.saveButton}
        </button>
        {savedAt && !dirty && (
          <span className="text-[11px] text-state-ok" data-testid="file-size-limits-saved">
            ✓ {labels.savedAt} {savedAt}
          </span>
        )}
        {error && (
          <span className="text-[11px] text-state-err" data-testid="file-size-limits-error">
            ✗ {error}
          </span>
        )}
      </div>
    </div>
  );
}
