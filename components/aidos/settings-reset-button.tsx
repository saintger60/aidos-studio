'use client';

import { useState } from 'react';

interface SettingsResetButtonProps {
  labels: {
    button: string;
    confirm: string;
    success: string;
  };
}

/**
 * Dangerous action: deletes .aidos/settings.json so the loader reverts to
 * DEFAULT_SETTINGS. Requires a native confirm() click before firing, then
 * reloads the page so the Settings form rehydrates with the defaults.
 */
export function SettingsResetButton({ labels }: SettingsResetButtonProps) {
  const [pending, setPending] = useState(false);

  async function onClick() {
    if (pending) return;
    const ok = typeof window !== 'undefined' && window.confirm(labels.confirm);
    if (!ok) return;
    setPending(true);
    try {
      const res = await fetch('/api/aidos/settings', { method: 'DELETE' });
      if (res.ok) {
        window.location.reload();
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="rounded-pill border border-state-err/50 bg-state-err/10 px-4 py-1.5 text-xs text-state-err transition-colors hover:bg-state-err/20 disabled:opacity-60"
      data-testid="settings-reset-button"
    >
      {labels.button}
    </button>
  );
}
