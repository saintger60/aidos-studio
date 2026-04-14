import { loadSessionState, type SessionStatus } from '@/lib/aidos/session';
import { loadGitStatus } from '@/lib/aidos/git';
import { getLocale, getTranslator } from '@/lib/aidos/i18n';
import { WindowFrame } from '@/components/ui/window-frame';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

type Tone = 'ok' | 'warn' | 'err' | 'neutral';

const TONE_CLASS: Record<Tone, string> = {
  ok: 'text-state-ok',
  warn: 'text-state-warn',
  err: 'text-state-err',
  neutral: 'text-fg',
};

function sessionTone(status: SessionStatus): Tone {
  if (status === 'active') return 'ok';
  if (status === 'blocked') return 'err';
  if (status === 'paused') return 'warn';
  return 'neutral';
}

export default function HealthPage() {
  const session = loadSessionState();
  const git = loadGitStatus();
  const locale = getLocale();
  const t = getTranslator(locale);

  // Localized session-status labels (active/blocked/paused/initialized/unknown)
  // come from the strip translations, so we don't duplicate them here.
  const statusLabel = (s: SessionStatus | 'unknown'): string =>
    t(`strip.status.${s}` as const);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <WindowFrame
        title="session-state.json"
        status={
          session?.sessionLock.active
            ? t('health.session.statusBadge.locked')
            : t('health.session.statusBadge.idle')
        }
        statusTone={session?.sessionLock.active ? 'ok' : 'neutral'}
      >
        {session ? (
          <div className="space-y-2 text-sm">
            <Row
              label={t('health.session.statusKey')}
              value={statusLabel(session.lastSession.status)}
              tone={sessionTone(session.lastSession.status)}
            />
            <Row
              label={t('health.session.lockedKey')}
              value={
                session.sessionLock.active ? t('health.session.yes') : t('health.session.no')
              }
              tone={session.sessionLock.active ? 'ok' : 'neutral'}
            />
            <Row
              label={t('health.session.lastTaskKey')}
              value={session.lastSession.lastTaskCompleted ?? '—'}
            />
            <Row
              label={t('health.session.attemptedKey')}
              value={session.lastSession.lastTaskAttempted ?? '—'}
            />

            {session.lastSession.workingSummary && (
              <Section label={t('health.session.summary')}>
                <p className="text-xs text-fg-dim">{session.lastSession.workingSummary}</p>
              </Section>
            )}

            {session.lastSession.blockers.length > 0 && (
              <Section label={t('health.session.blockers')} tone="err">
                <ul className="space-y-0.5 text-xs">
                  {session.lastSession.blockers.map((b, i) => (
                    <li key={i} className="text-fg-dim">
                      - {b}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {session.lastSession.openQuestions.length > 0 && (
              <Section label={t('health.session.openQuestions')} tone="warn">
                <ul className="space-y-0.5 text-xs">
                  {session.lastSession.openQuestions.map((q, i) => (
                    <li key={i} className="text-fg-dim">
                      ? {q}
                    </li>
                  ))}
                </ul>
              </Section>
            )}
          </div>
        ) : (
          <p className="text-xs text-fg-comment">{t('health.session.empty')}</p>
        )}
      </WindowFrame>

      <WindowFrame
        title="git status"
        status={
          git && git.uncommitted > 0
            ? t('health.git.statusBadge.dirty')
            : t('health.git.statusBadge.clean')
        }
        statusTone={git && git.uncommitted > 0 ? 'warn' : 'ok'}
      >
        {git ? (
          <div className="space-y-2 text-sm">
            <Row label={t('health.git.branch')} value={git.branch} tone="neutral" />
            <Row
              label={t('health.git.uncommitted')}
              value={String(git.uncommitted)}
              tone={git.uncommitted > 0 ? 'warn' : 'ok'}
            />
            <Row label={t('health.git.ahead')} value={String(git.ahead)} tone="neutral" />
            <Row
              label={t('health.git.behind')}
              value={String(git.behind)}
              tone={git.behind > 0 ? 'warn' : 'neutral'}
            />
            {git.lastCommit && (
              <Section label={t('health.git.lastCommit')}>
                <p className="truncate text-xs">
                  <span className="text-amber">{git.lastCommit.hash}</span>
                  <span className="ml-2 text-fg-dim">{git.lastCommit.message}</span>
                </p>
                <p className="mt-0.5 text-[10px] text-fg-comment">
                  {new Date(git.lastCommit.date).toLocaleString()}
                </p>
              </Section>
            )}
          </div>
        ) : (
          <p className="text-xs text-fg-comment">{t('health.git.empty')}</p>
        )}
      </WindowFrame>
    </div>
  );
}

function Row({ label, value, tone = 'neutral' }: { label: string; value: string; tone?: Tone }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-xs text-fg-comment">{label}</span>
      <span className={cn('truncate text-right text-sm tabular-nums', TONE_CLASS[tone])}>
        {value}
      </span>
    </div>
  );
}

function Section({
  label,
  tone = 'neutral',
  children,
}: {
  label: string;
  tone?: Tone;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-3 border-t border-border pt-3">
      <p
        className={cn(
          'text-[10px] uppercase tracking-wider',
          tone === 'err' ? 'text-state-err' : tone === 'warn' ? 'text-state-warn' : 'text-fg-comment'
        )}
      >
        {label}
      </p>
      <div className="mt-1">{children}</div>
    </div>
  );
}
