import type { SessionSummary } from '@/lib/aidos/session-summary';
import type { Translator } from '@/lib/aidos/i18n';
import { relativeTime } from '@/lib/aidos/relative-time';
import { cn } from '@/lib/utils';

interface SessionStatusStripProps {
  summary: SessionSummary;
  t: Translator;
}

/**
 * Always-visible thin bar under the StudioHeader showing the pulse of the
 * project: session state, uncommitted changes, last gate result, current task.
 *
 * Rendered from the AIDOS layout so every tab (Overview/Roadmap/Governance/
 * Settings) shares the same status context.
 */
export function SessionStatusStrip({ summary, t }: SessionStatusStripProps) {
  const statusTone = sessionTone(summary.sessionStatus);
  const statusLabel = t(`strip.status.${summary.sessionStatus}` as const);

  const gateTone =
    summary.lastGateResult === 'PASS'
      ? 'ok'
      : summary.lastGateResult === 'FAIL'
        ? 'err'
        : summary.lastGateResult === 'ERROR'
          ? 'warn'
          : 'neutral';

  const gateLabel = summary.lastGateResult
    ? summary.lastGateResult === 'PASS'
      ? t('strip.gate.pass')
      : summary.lastGateResult === 'FAIL'
        ? t('strip.gate.fail', { n: summary.lastGateCount })
        : t('strip.gate.error')
    : t('strip.gate.never');

  const uncommittedLabel =
    summary.uncommittedChanges > 0
      ? t('strip.uncommitted', { n: summary.uncommittedChanges })
      : null;

  const blockerLabel =
    summary.blockerCount > 0
      ? t('strip.blockers', { n: summary.blockerCount, s: summary.blockerCount === 1 ? '' : 's' })
      : null;

  const questionLabel =
    summary.openQuestionCount > 0
      ? t('strip.questions', {
          n: summary.openQuestionCount,
          s: summary.openQuestionCount === 1 ? '' : 's',
        })
      : null;

  return (
    <div
      data-testid="session-status-strip"
      className="sticky top-[49px] z-30 border-b border-border-strong bg-bg-raised/95 px-6 py-2 text-[11px] backdrop-blur-md shadow-[0_1px_0_0_hsl(var(--border)/0.4)]"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 text-fg-dim">
        <span className={cn('flex items-center gap-1.5', TONE_FG[statusTone])}>
          <Dot tone={statusTone} /> {statusLabel}
          {summary.sessionLocked && (
            <span className="ml-1 rounded-pill border border-amber/40 px-1.5 text-[9px] text-amber">
              {t('strip.locked')}
            </span>
          )}
        </span>

        {summary.gitBranch && (
          <span className="text-fg-comment">
            <span className="text-syntax-keyword">{t('strip.branch')}:</span>{' '}
            <span className="text-fg">{summary.gitBranch}</span>
            {(summary.ahead > 0 || summary.behind > 0) && (
              <span className="ml-1 text-state-warn">
                {summary.ahead > 0 && `↑${summary.ahead}`}
                {summary.behind > 0 && `↓${summary.behind}`}
              </span>
            )}
          </span>
        )}

        {uncommittedLabel && (
          <span className="text-state-warn">● {uncommittedLabel}</span>
        )}

        {blockerLabel && <span className="text-state-err">⚠ {blockerLabel}</span>}

        {questionLabel && <span className="text-state-warn">? {questionLabel}</span>}

        <span className={cn('flex items-center gap-1', TONE_FG[gateTone])}>
          <Dot tone={gateTone} />
          {gateLabel}
          {summary.lastGateAt && (
            <span className="ml-1 text-fg-comment">· {relativeTime(summary.lastGateAt, t)}</span>
          )}
        </span>

        {summary.currentTask && (
          <span className="ml-auto text-fg-comment">
            {t('strip.currentTask')}:{' '}
            <span className="text-amber-bright">{summary.currentTask}</span>
          </span>
        )}
      </div>
    </div>
  );
}

type Tone = 'ok' | 'warn' | 'err' | 'neutral';

const TONE_FG: Record<Tone, string> = {
  ok: 'text-state-ok',
  warn: 'text-state-warn',
  err: 'text-state-err',
  neutral: 'text-fg-dim',
};

const TONE_BG: Record<Tone, string> = {
  ok: 'bg-state-ok',
  warn: 'bg-state-warn',
  err: 'bg-state-err',
  neutral: 'bg-fg-comment',
};

function Dot({ tone }: { tone: Tone }) {
  return <span className={cn('h-1.5 w-1.5 rounded-full', TONE_BG[tone])} aria-hidden="true" />;
}

function sessionTone(status: SessionSummary['sessionStatus']): Tone {
  if (status === 'active') return 'ok';
  if (status === 'blocked') return 'err';
  if (status === 'paused') return 'warn';
  return 'neutral';
}
