'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Locale } from '@/lib/aidos/i18n';
import { cn } from '@/lib/utils';

/**
 * Language toggle.
 *
 * Flow:
 *   1. POST /api/aidos/locale → server sets aidos-locale cookie
 *   2. Await res.json() → ensures the Set-Cookie header was committed
 *   3. router.refresh() → re-runs Server Components with the new cookie
 *
 * We do NOT mirror `current` in local state — the prop is the single
 * source of truth. After router.refresh() re-renders the parent,
 * `current` comes back with the new locale automatically.
 */
export function LanguageToggle({ current }: { current: Locale }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function toggle() {
    if (pending) return;
    setPending(true);
    const next: Locale = current === 'tr' ? 'en' : 'tr';
    try {
      const res = await fetch('/api/aidos/locale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale: next }),
      });
      if (!res.ok) return;
      // Consume body so the response — and its Set-Cookie header — is
      // fully committed before we ask Next to re-render.
      await res.json().catch(() => null);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-label={`Switch to ${current === 'tr' ? 'English' : 'Türkçe'}`}
      className={cn(
        'rounded-pill border border-border px-3 py-1 text-2xs text-fg-dim transition-colors hover:border-border-strong hover:text-fg',
        pending && 'opacity-60'
      )}
    >
      [ {current === 'tr' ? 'TR' : 'EN'} ]
    </button>
  );
}
