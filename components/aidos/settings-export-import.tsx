'use client';

import { useRef, useState } from 'react';
import type { AutomationSettings } from '@/lib/aidos/settings-schema';
import { AutomationSettingsSchema } from '@/lib/aidos/settings-schema';
import { cn } from '@/lib/utils';

interface SettingsExportImportProps {
  current: AutomationSettings;
  labels: {
    export: string;
    import: string;
    importSuccess: string;
    importInvalid: string;
  };
}

/**
 * Two buttons + hidden file input that let the user round-trip their
 * settings.json through the filesystem — useful for sharing config
 * between projects or rolling back a bad change.
 *
 * Export: generates a blob URL for the current in-memory settings and
 * triggers a download. No server involvement.
 *
 * Import: file picker → parse JSON → Zod validate → PATCH /api/aidos/settings
 * → reload so the form rehydrates from the new server state.
 */
export function SettingsExportImport({ current, labels }: SettingsExportImportProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<
    { type: 'success' | 'error'; message: string } | null
  >(null);
  const [pending, setPending] = useState(false);

  function onExport() {
    const date = new Date().toISOString().slice(0, 10);
    const filename = `aidos-settings-${date}.json`;
    const blob = new Blob([JSON.stringify(current, null, 2) + '\n'], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function onFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus(null);
    setPending(true);
    try {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        setStatus({ type: 'error', message: labels.importInvalid });
        return;
      }
      const validated = AutomationSettingsSchema.safeParse(parsed);
      if (!validated.success) {
        setStatus({ type: 'error', message: labels.importInvalid });
        return;
      }
      // Send the validated settings to the PATCH endpoint
      const res = await fetch('/api/aidos/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validated.data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setStatus({
          type: 'error',
          message: body.error ?? `HTTP ${res.status}`,
        });
        return;
      }
      setStatus({ type: 'success', message: labels.importSuccess });
      // Reload so the form + server state sync
      setTimeout(() => window.location.reload(), 800);
    } finally {
      setPending(false);
      // Clear the input so the same file can be re-imported
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="settings-export-import">
      <button
        type="button"
        onClick={onExport}
        className="rounded-pill border border-border px-3 py-1 text-[11px] text-fg-dim hover:border-border-strong hover:text-fg"
        data-testid="settings-export-button"
      >
        {labels.export}
      </button>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={pending}
        className="rounded-pill border border-border px-3 py-1 text-[11px] text-fg-dim hover:border-border-strong hover:text-fg disabled:opacity-60"
        data-testid="settings-import-button"
      >
        {labels.import}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        onChange={onFilePicked}
        className="hidden"
        data-testid="settings-import-file-input"
      />
      {status && (
        <span
          className={cn(
            'text-[11px]',
            status.type === 'success' ? 'text-state-ok' : 'text-state-err'
          )}
          data-testid={status.type === 'success' ? 'import-success' : 'import-error'}
        >
          {status.type === 'success' ? '✓ ' : '✗ '}
          {status.message}
        </span>
      )}
    </div>
  );
}
