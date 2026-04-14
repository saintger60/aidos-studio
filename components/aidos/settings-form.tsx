'use client';

import { useCallback, useState, useTransition } from 'react';
import type { AutomationSettings } from '@/lib/aidos/settings-schema';
import { WindowFrame } from '@/components/ui/window-frame';
import { CheckCatalog, type CheckCatalogLabels } from './check-catalog';
import { SettingsResetButton } from './settings-reset-button';
import { SettingsExportImport } from './settings-export-import';
import { FileSizeLimits, type FileSizeLimitsLabels } from './file-size-limits';
import { cn } from '@/lib/utils';

type Section = keyof AutomationSettings;

interface ToggleLabels {
  comment: string;
  manual: string;
}

export interface SettingsFormLabels {
  checkCatalog: CheckCatalogLabels;
  checkCatalogStatusActive: string;
  checkCatalogStatusMutedTemplate: string; // "{n} muted" — client interpolates
  resetTitle: string;
  resetDescription: string;
  resetButton: string;
  resetConfirm: string;
  resetSuccess: string;
  exportButton: string;
  importButton: string;
  importSuccess: string;
  importInvalid: string;
  fileSizeLimits: FileSizeLimitsLabels;

  // Localized form chrome
  auto: string;
  manual: string;
  unsaved: string; // window-frame status when dirty (e.g. "● unsaved")
  savedAt: string; // window-frame status prefix (e.g. "saved")
  saveButton: string;
  savingLabel: string;
  discardButton: string;
  statusUnsaved: string;
  statusSavedTemplate: string; // "// saved at {time}"
  statusIdle: string;
  errorTemplate: string; // "// error: {msg}"

  // WindowFrame titles
  frameGit: string;
  frameHooks: string;
  frameGate: string;
  frameRouter: string;
  frameMemory: string;
  frameCheckCatalog: string;
  frameFileSizeLimits: string;
  frameReset: string;

  // Per-toggle comment + manual hint
  toggles: {
    git: {
      autoCommitOnPass: ToggleLabels;
      autoPush: ToggleLabels;
      conventionalCommitsStrict: ToggleLabels;
      requireHooks: ToggleLabels;
    };
    hooks: {
      sessionStart: ToggleLabels;
      userPromptSubmit: ToggleLabels;
      postToolUse: ToggleLabels;
    };
    gate: {
      mode: { comment: string };
      severityThreshold: { comment: string };
    };
    router: {
      silentMode: ToggleLabels;
    };
    memory: {
      autoSaveDecisions: ToggleLabels;
    };
  };
}

export interface SettingsFormProps {
  initial: AutomationSettings;
  initialFileSizeLimits: Record<string, number>;
  // Flattened labels pre-resolved on the server so the client doesn't hold
  // a Translator closure (which can't cross the Server/Client boundary).
  labels: SettingsFormLabels;
}

export function SettingsForm({ initial, initialFileSizeLimits, labels }: SettingsFormProps) {
  const [settings, setSettings] = useState<AutomationSettings>(initial);
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function update<S extends Section, K extends keyof AutomationSettings[S]>(
    section: S,
    key: K,
    value: AutomationSettings[S][K]
  ) {
    setSettings((prev) => ({
      ...prev,
      [section]: { ...prev[section], [key]: value },
    }));
    setDirty(true);
    setSavedAt(null);
    setError(null);
  }

  const toggleCheck = useCallback((type: string) => {
    setSettings((prev) => {
      const curr = prev.gate.disabledChecks;
      const next = curr.includes(type) ? curr.filter((t) => t !== type) : [...curr, type];
      return { ...prev, gate: { ...prev.gate, disabledChecks: next } };
    });
    setDirty(true);
    setSavedAt(null);
    setError(null);
  }, []);

  const bulkCheck = useCallback((types: string[], mute: boolean) => {
    setSettings((prev) => {
      const set = new Set(prev.gate.disabledChecks);
      if (mute) types.forEach((t) => set.add(t));
      else types.forEach((t) => set.delete(t));
      return { ...prev, gate: { ...prev.gate, disabledChecks: Array.from(set).sort() } };
    });
    setDirty(true);
    setSavedAt(null);
    setError(null);
  }, []);

  function save() {
    startTransition(async () => {
      try {
        const res = await fetch('/api/aidos/settings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(settings),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          setError(body.error ?? 'Failed to save');
          return;
        }
        setDirty(false);
        setSavedAt(new Date().toLocaleTimeString());
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Network error');
      }
    });
  }

  function reset() {
    setSettings(initial);
    setDirty(false);
    setError(null);
  }

  // Common labels passed into every Toggle for auto/manual badge text
  const tCommon = { autoLabel: labels.auto, manualLabel: labels.manual };

  return (
    <div className="space-y-4 pb-24">
      <WindowFrame
        title={labels.frameGit}
        status={dirty ? labels.unsaved : savedAt ? `${labels.savedAt} ${savedAt}` : ''}
        statusTone={dirty ? 'warn' : savedAt ? 'ok' : 'neutral'}
      >
        <Toggle
          label="autoCommitOnPass"
          comment={labels.toggles.git.autoCommitOnPass.comment}
          manual={labels.toggles.git.autoCommitOnPass.manual}
          value={settings.git.autoCommitOnPass}
          {...tCommon}
          onChange={(v) => update('git', 'autoCommitOnPass', v)}
        />
        <Toggle
          label="autoPush"
          comment={labels.toggles.git.autoPush.comment}
          manual={labels.toggles.git.autoPush.manual}
          value={settings.git.autoPush}
          {...tCommon}
          onChange={(v) => update('git', 'autoPush', v)}
        />
        <Toggle
          label="conventionalCommitsStrict"
          comment={labels.toggles.git.conventionalCommitsStrict.comment}
          manual={labels.toggles.git.conventionalCommitsStrict.manual}
          value={settings.git.conventionalCommitsStrict}
          {...tCommon}
          onChange={(v) => update('git', 'conventionalCommitsStrict', v)}
        />
        <Toggle
          label="requireHooks"
          comment={labels.toggles.git.requireHooks.comment}
          manual={labels.toggles.git.requireHooks.manual}
          value={settings.git.requireHooks}
          {...tCommon}
          onChange={(v) => update('git', 'requireHooks', v)}
        />
      </WindowFrame>

      <WindowFrame title={labels.frameHooks}>
        <Toggle
          label="sessionStart"
          comment={labels.toggles.hooks.sessionStart.comment}
          manual={labels.toggles.hooks.sessionStart.manual}
          value={settings.hooks.sessionStart}
          {...tCommon}
          onChange={(v) => update('hooks', 'sessionStart', v)}
        />
        <Toggle
          label="userPromptSubmit"
          comment={labels.toggles.hooks.userPromptSubmit.comment}
          manual={labels.toggles.hooks.userPromptSubmit.manual}
          value={settings.hooks.userPromptSubmit}
          {...tCommon}
          onChange={(v) => update('hooks', 'userPromptSubmit', v)}
        />
        <Toggle
          label="postToolUse"
          comment={labels.toggles.hooks.postToolUse.comment}
          manual={labels.toggles.hooks.postToolUse.manual}
          value={settings.hooks.postToolUse}
          {...tCommon}
          onChange={(v) => update('hooks', 'postToolUse', v)}
        />
      </WindowFrame>

      <WindowFrame title={labels.frameGate}>
        <Select
          label="mode"
          comment={labels.toggles.gate.mode.comment}
          value={settings.gate.mode}
          options={['fast', 'dev', 'full']}
          onChange={(v) => update('gate', 'mode', v as 'fast' | 'dev' | 'full')}
        />
        <Select
          label="severityThreshold"
          comment={labels.toggles.gate.severityThreshold.comment}
          value={settings.gate.severityThreshold}
          options={['minor', 'major', 'critical']}
          onChange={(v) =>
            update('gate', 'severityThreshold', v as 'minor' | 'major' | 'critical')
          }
        />
      </WindowFrame>

      <WindowFrame title={labels.frameRouter}>
        <Toggle
          label="silentMode"
          comment={labels.toggles.router.silentMode.comment}
          manual={labels.toggles.router.silentMode.manual}
          value={settings.router.silentMode}
          {...tCommon}
          onChange={(v) => update('router', 'silentMode', v)}
        />
      </WindowFrame>

      <WindowFrame title={labels.frameMemory}>
        <Toggle
          label="autoSaveDecisions"
          comment={labels.toggles.memory.autoSaveDecisions.comment}
          manual={labels.toggles.memory.autoSaveDecisions.manual}
          value={settings.memory.autoSaveDecisions}
          {...tCommon}
          onChange={(v) => update('memory', 'autoSaveDecisions', v)}
        />
      </WindowFrame>

      <WindowFrame
        title={labels.frameCheckCatalog}
        status={
          settings.gate.disabledChecks.length === 0
            ? labels.checkCatalogStatusActive
            : labels.checkCatalogStatusMutedTemplate.replace(
                '{n}',
                String(settings.gate.disabledChecks.length)
              )
        }
        statusTone={settings.gate.disabledChecks.length === 0 ? 'ok' : 'warn'}
      >
        <CheckCatalog
          disabled={settings.gate.disabledChecks}
          onToggle={toggleCheck}
          onBulk={bulkCheck}
          labels={labels.checkCatalog}
        />
      </WindowFrame>

      <WindowFrame
        title={labels.frameFileSizeLimits}
        status={`${Object.keys(initialFileSizeLimits).length} layers`}
        statusTone="neutral"
      >
        <FileSizeLimits initial={initialFileSizeLimits} labels={labels.fileSizeLimits} />
      </WindowFrame>

      <WindowFrame title={labels.frameReset} status="danger" statusTone="err">
        <p className="text-xs text-fg-dim">{labels.resetTitle}</p>
        <p className="mt-1 text-[11px] text-fg-comment">{labels.resetDescription}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <SettingsResetButton
            labels={{
              button: labels.resetButton,
              confirm: labels.resetConfirm,
              success: labels.resetSuccess,
            }}
          />
          <SettingsExportImport
            current={settings}
            labels={{
              export: labels.exportButton,
              import: labels.importButton,
              importSuccess: labels.importSuccess,
              importInvalid: labels.importInvalid,
            }}
          />
        </div>
      </WindowFrame>

      {/* Sticky save bar */}
      <div className="fixed inset-x-0 bottom-4 z-30 mx-auto flex max-w-7xl items-center justify-end gap-3 px-6">
        <div
          className={cn(
            'flex items-center gap-3 rounded-panel border bg-bg-panel px-4 py-2.5 shadow-[0_8px_32px_hsl(var(--bg)/0.9)] backdrop-blur',
            dirty ? 'border-amber/50' : 'border-border'
          )}
        >
          <span className="text-[11px] text-fg-comment">
            {error
              ? labels.errorTemplate.replace('{msg}', error)
              : dirty
                ? labels.statusUnsaved
                : savedAt
                  ? labels.statusSavedTemplate.replace('{time}', savedAt)
                  : labels.statusIdle}
          </span>
          {dirty && (
            <button
              type="button"
              onClick={reset}
              className="rounded-pill border border-border px-3 py-1 text-[11px] text-fg-dim hover:border-border-strong hover:text-fg"
            >
              {labels.discardButton}
            </button>
          )}
          <button
            type="button"
            disabled={!dirty || pending}
            onClick={save}
            data-testid="settings-form-save"
            className={cn(
              'rounded-pill border px-4 py-1 text-[11px] transition-colors',
              dirty && !pending
                ? 'border-amber bg-amber/15 text-amber-bright hover:bg-amber/25'
                : 'border-border text-fg-comment'
            )}
          >
            {pending ? `[ ${labels.savingLabel} ]` : labels.saveButton}
          </button>
        </div>
      </div>
    </div>
  );
}

function Toggle({
  label,
  comment,
  manual,
  value,
  autoLabel,
  manualLabel,
  onChange,
}: {
  label: string;
  comment: string;
  manual: string;
  value: boolean;
  autoLabel: string;
  manualLabel: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3 last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-sm text-fg">{label}</span>
          <span className="text-syntax-punct">:</span>
          <span className={cn('text-xs', value ? 'text-state-ok' : 'text-fg-dim')}>
            {value ? autoLabel : manualLabel}
          </span>
        </div>
        <p className="text-[10px] text-fg-comment">{`// ${comment}`}</p>
        {!value && <p className="text-[10px] text-amber-dim">{`// ${manual}`}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={label}
        onClick={() => onChange(!value)}
        className={cn(
          'relative h-[22px] w-10 shrink-0 rounded-pill border transition-colors',
          value ? 'border-amber bg-amber/20' : 'border-border bg-bg'
        )}
      >
        <span
          className={cn(
            'absolute top-[2px] h-[14px] w-[14px] rounded-full transition-transform',
            value ? 'translate-x-[20px] bg-amber' : 'translate-x-[2px] bg-fg-dim'
          )}
        />
      </button>
    </div>
  );
}

function Select({
  label,
  comment,
  value,
  options,
  onChange,
}: {
  label: string;
  comment: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3 last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-sm text-fg">{label}</span>
          <span className="text-syntax-punct">:</span>
          <span className="text-xs text-amber-bright">{value}</span>
        </div>
        <p className="text-[10px] text-fg-comment">{`// ${comment}`}</p>
      </div>
      <div className="flex shrink-0 gap-1">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              'rounded-pill border px-2.5 py-0.5 text-[11px]',
              value === opt
                ? 'border-amber bg-amber/15 text-amber-bright'
                : 'border-border text-fg-dim hover:border-border-strong'
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
