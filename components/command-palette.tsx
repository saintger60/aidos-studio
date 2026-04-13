'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import type { Project } from '@/domain/models/project';

// Zod response schema for the intent-classifier API response.
// See .devos/runtime-validation.md — validate at every boundary.
const IntentResponseSchema = z.object({
  data: z.object({
    intent: z.enum([
      'new_project',
      'adopt_existing',
      'open_project',
      'run_migrate',
      'run_gate',
      'query_metrics',
      'show_docs',
      'help',
      'unknown',
    ]),
    confidence: z.number().min(0).max(1),
    projectId: z.string().nullable(),
    target: z.string().nullable(),
    reasoning: z.string(),
  }),
  error: z.null(),
});

interface CommandPaletteProps {
  projects: Project[];
}

export function CommandPalette({ projects }: CommandPaletteProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // ⌘K / Ctrl+K shortcut
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    } else {
      setInput('');
      setError(null);
      setBusy(false);
    }
  }, [open]);

  const submit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = input.trim();
      if (!trimmed || busy) return;
      setBusy(true);
      setError(null);

      try {
        const res = await fetch('/api/intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: trimmed, projectIds: projects.map((p) => p.id) }),
        });

        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
          throw new Error(body.error?.message ?? `HTTP ${res.status}`);
        }

        const parsed = IntentResponseSchema.safeParse(await res.json());
        if (!parsed.success) {
          throw new Error('Invalid response from intent classifier');
        }

        const { intent, projectId } = parsed.data.data;
        dispatch(intent, projectId);
        setOpen(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        setBusy(false);
      }
    },
    [input, busy, projects, router]
  );

  function dispatch(intent: string, projectId: string | null) {
    switch (intent) {
      case 'new_project':
        router.push('/new');
        break;
      case 'adopt_existing':
        router.push('/adopt');
        break;
      case 'open_project':
        if (projectId) router.push(`/project/${projectId}`);
        break;
      case 'run_migrate':
        if (projectId) router.push(`/project/${projectId}?action=migrate`);
        break;
      case 'run_gate':
        if (projectId) router.push(`/project/${projectId}?action=gate`);
        break;
      case 'query_metrics':
        router.push('/dashboard');
        break;
      case 'show_docs':
        router.push('/docs');
        break;
      case 'help':
      default:
        router.push('/help');
        break;
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open command palette"
        className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-3 text-sm font-medium shadow-lg hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">⌘K</kbd>
        <span>Tell AIDeveloperOS what you want</span>
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="command-palette-title"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[18vh]"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <form
        onSubmit={submit}
        className="w-full max-w-2xl rounded-2xl border border-border bg-card shadow-2xl"
      >
        <label htmlFor="command-palette-input" className="sr-only" id="command-palette-title">
          Tell AIDeveloperOS what you want
        </label>
        <div className="flex items-center gap-3 px-5 py-4">
          <span className="text-muted-foreground" aria-hidden="true">⌘K</span>
          <input
            id="command-palette-input"
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. ben bir proje başlatmak istiyorum"
            autoComplete="off"
            spellCheck={false}
            disabled={busy}
            className="flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground disabled:opacity-60"
          />
          {busy && (
            <span className="text-sm text-muted-foreground" aria-live="polite">
              thinking…
            </span>
          )}
        </div>
        {error && (
          <div className="border-t border-border px-5 py-3 text-sm text-rose-500" role="alert">
            {error}
          </div>
        )}
        <div className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
          Press <kbd className="rounded bg-muted px-1 py-0.5 font-mono">Enter</kbd> to send ·{' '}
          <kbd className="rounded bg-muted px-1 py-0.5 font-mono">Esc</kbd> to close
        </div>
      </form>
    </div>
  );
}
