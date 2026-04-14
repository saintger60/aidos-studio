import type { PlanSummary, PlanTask, PlanStory, PlanEpic } from '@/lib/aidos/plan';
import { findTaskById, findNextTodo } from '@/lib/aidos/plan';
import type { Checkpoint } from '@/lib/aidos/checkpoint';
import type { Translator } from '@/lib/aidos/i18n';
import { cn } from '@/lib/utils';

interface TaskSpotlightProps {
  plan: PlanSummary;
  checkpoint: Checkpoint;
  t: Translator;
}

/**
 * Two cards side-by-side: the currently in-progress task (from checkpoint)
 * and the next runnable task (first todo in declaration order).
 *
 * Both cards degrade gracefully when their source data is missing — e.g.
 * a fresh project with no checkpoint shows "no active task yet" instead
 * of an error.
 */
export function TaskSpotlight({ plan, checkpoint, t }: TaskSpotlightProps) {
  const current = checkpoint.inProgress ? findTaskById(plan, checkpoint.inProgress) : null;
  const next = findNextTodo(plan);
  const hasFailed = checkpoint.totalFailed > 0;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <CurrentTaskCard
        current={current}
        currentId={checkpoint.inProgress}
        failedCount={checkpoint.totalFailed}
        t={t}
      />
      <NextTaskCard next={next} isFirstTodo={current === null} t={t} />
      {hasFailed && (
        <div className="rounded-panel border border-state-err/40 bg-state-err/5 px-4 py-3 text-xs md:col-span-2">
          <p className="text-state-err">
            {t('taskSpotlight.failed', { n: checkpoint.totalFailed })}
          </p>
          {checkpoint.failed.length > 0 && (
            <ul className="mt-1 space-y-0.5 text-[11px] text-fg-dim">
              {checkpoint.failed.slice(0, 3).map((f) => (
                <li key={f.taskId}>
                  <span className="text-amber">{f.taskId}</span>{' '}
                  <span className="text-fg-comment">· {f.reason || 'unknown reason'}</span>
                  {f.retryCount > 0 && (
                    <span className="ml-1 text-fg-comment">(retried {f.retryCount}×)</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function CurrentTaskCard({
  current,
  currentId,
  failedCount,
  t,
}: {
  current: { task: PlanTask; story: PlanStory; epic: PlanEpic } | null;
  currentId: string | null;
  failedCount: number;
  t: Translator;
}) {
  return (
    <div
      className="rounded-panel border border-amber/30 bg-amber/5 p-4"
      data-testid="current-task-card"
    >
      <p className="text-[10px] uppercase tracking-wider text-amber">
        {t('taskSpotlight.current.title')}
      </p>
      {current ? (
        <div className="mt-2">
          <p className="text-sm text-fg">{current.task.title}</p>
          <p className="mt-1 text-[11px] text-fg-comment">
            <span className="text-amber">{current.task.id}</span>
            {' · '}
            <span>
              {current.epic.title} / {current.story.title}
            </span>
          </p>
        </div>
      ) : currentId ? (
        <p className="mt-2 text-xs text-fg-dim">
          {t('taskSpotlight.current.orphan')}{' '}
          <span className="text-amber">{currentId}</span>
        </p>
      ) : (
        <p className="mt-2 text-xs text-fg-comment">{t('taskSpotlight.current.idle')}</p>
      )}
      {failedCount > 0 && (
        <p className="mt-2 text-[10px] text-state-err">
          ⚠ {t('taskSpotlight.current.retries', { n: failedCount })}
        </p>
      )}
    </div>
  );
}

function NextTaskCard({
  next,
  isFirstTodo,
  t,
}: {
  next: { task: PlanTask; story: PlanStory; epic: PlanEpic } | null;
  isFirstTodo: boolean;
  t: Translator;
}) {
  return (
    <div
      className="rounded-panel border border-border bg-bg p-4"
      data-testid="next-task-card"
    >
      <p className="text-[10px] uppercase tracking-wider text-fg-comment">
        {isFirstTodo ? t('taskSpotlight.next.first') : t('taskSpotlight.next.title')}
      </p>
      {next ? (
        <div className="mt-2">
          <p className="text-sm text-fg">{next.task.title}</p>
          <p className="mt-1 text-[11px] text-fg-comment">
            <span className="text-amber">{next.task.id}</span>
            {' · '}
            <span>
              {next.epic.title} / {next.story.title}
            </span>
          </p>
          <span
            className={cn(
              'mt-2 inline-block rounded-pill border px-2 py-0.5 text-[9px] uppercase tracking-wider',
              'border-fg-dim/40 text-fg-dim'
            )}
          >
            {t('taskSpotlight.status.todo')}
          </span>
        </div>
      ) : (
        <p className="mt-2 text-xs text-state-ok">✓ {t('taskSpotlight.next.allDone')}</p>
      )}
    </div>
  );
}
