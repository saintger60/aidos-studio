import { loadPlan } from '@/lib/aidos/plan';
import { loadCheckpoint } from '@/lib/aidos/checkpoint';
import { loadMemoryIndex, scanDecisionsFromDisk } from '@/lib/aidos/memory';
import { getLocale, getTranslator } from '@/lib/aidos/i18n';
import { WindowFrame } from '@/components/ui/window-frame';
import { TaskSpotlight } from '@/components/aidos/task-spotlight';
import { DecisionList } from '@/components/aidos/decision-list';
import { AmendmentTimeline } from '@/components/aidos/amendment-timeline';
import { SaveDecisionForm } from '@/components/aidos/save-decision-form';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const STATUS_META = {
  done: { glyph: '[✓]', className: 'text-state-ok' },
  in_progress: { glyph: '[→]', className: 'text-amber-bright' },
  todo: { glyph: '[ ]', className: 'text-fg-dim' },
  blocked: { glyph: '[✗]', className: 'text-state-err' },
} as const;

export default function RoadmapPage() {
  const plan = loadPlan();
  const checkpoint = loadCheckpoint();
  const memory = loadMemoryIndex();
  const locale = getLocale();
  const t = getTranslator(locale);

  // Fall back to disk-scanning if index.json is missing but decisions/ has files
  const memoryDecisions =
    memory.decisions.length > 0 ? memory.decisions : scanDecisionsFromDisk();

  const planDecisions = plan?.decisions ?? [];
  const amendments = plan?.amendments ?? [];
  const totalDecisions = planDecisions.length + memoryDecisions.length;

  const saveForm = (
    <WindowFrame title="adr-save.sh" status="form" statusTone="neutral">
      <SaveDecisionForm
        labels={{
          decisionLabel: t('saveDecision.decisionLabel'),
          decisionPlaceholder: t('saveDecision.decisionPlaceholder'),
          rationaleLabel: t('saveDecision.rationaleLabel'),
          rationalePlaceholder: t('saveDecision.rationalePlaceholder'),
          submit: t('saveDecision.submit'),
          saving: t('saveDecision.saving'),
          success: t('saveDecision.success'),
          validation: t('saveDecision.validation'),
        }}
      />
    </WindowFrame>
  );

  const decisionsPanel = (
    <WindowFrame
      title="decisions.md"
      status={t('decisions.count', { n: totalDecisions })}
      statusTone={totalDecisions > 0 ? 'ok' : 'neutral'}
    >
      <DecisionList planDecisions={planDecisions} memoryDecisions={memoryDecisions} t={t} />
    </WindowFrame>
  );

  const amendmentsPanel = plan && amendments.length > 0 && (
    <WindowFrame
      title="amendments.log"
      status={t('amendments.count', { n: amendments.length })}
      statusTone="warn"
    >
      <AmendmentTimeline amendments={amendments} t={t} />
    </WindowFrame>
  );

  if (!plan) {
    return (
      <div className="space-y-4">
        <WindowFrame title="plan.json" status="missing" statusTone="warn">
          <p className="text-sm text-fg-dim">
            Bu projede henüz bir <code className="text-amber-bright">plan.json</code> yok.
          </p>
          <p className="mt-2 text-xs text-fg-comment">
            {"// Planı oluşturmak için Claude Code'da \"planı oluştur\" deyin"}
            <br />
            {'// ya da terminal: aidos-wizard'}
          </p>
        </WindowFrame>

        {decisionsPanel}
        {saveForm}
      </div>
    );
  }

  const pct =
    plan.totals.tasks > 0 ? Math.round((plan.totals.done / plan.totals.tasks) * 100) : 0;

  return (
    <div className="space-y-4">
      <WindowFrame title="task-spotlight.sh" status="live" statusTone="ok">
        <TaskSpotlight plan={plan} checkpoint={checkpoint} t={t} />
      </WindowFrame>

      <WindowFrame
        title="plan.json → summary"
        status="live"
        statusTone="ok"
        contentClassName="p-6"
      >
        <div className="grid gap-4 md:grid-cols-5">
          <Stat label="epics" value={plan.totals.epics} />
          <Stat label="stories" value={plan.totals.stories} />
          <Stat label="tasks" value={plan.totals.tasks} />
          <Stat label="done" value={plan.totals.done} tone="ok" />
          <Stat label="progress" value={`${pct}%`} tone="amber" />
        </div>
        <div className="mt-5 h-[3px] w-full overflow-hidden rounded-pill bg-border">
          <div
            className="h-full bg-amber transition-[width]"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] text-fg-comment">
          {`// ${plan.totals.done} done · ${plan.totals.inProgress} in progress · ${
            plan.totals.tasks - plan.totals.done - plan.totals.inProgress
          } todo${plan.totals.blocked ? ` · ${plan.totals.blocked} blocked` : ''}`}
        </p>
      </WindowFrame>

      {plan.epics.map((epic) => (
        <WindowFrame key={epic.id} title={`${epic.id}.epic`} status={epic.title} statusTone="neutral">
          <ul className="space-y-4">
            {epic.stories.map((story) => (
              <li key={story.id}>
                <p className="text-xs text-fg">
                  <span className="mr-2 text-amber">{story.id}</span>
                  {story.title}
                </p>
                <ul className="mt-2 space-y-1 border-l border-border pl-4">
                  {story.tasks.map((task) => {
                    const meta = STATUS_META[task.status];
                    return (
                      <li key={task.id} className="flex items-start gap-2 text-[11px]">
                        <span className={cn('shrink-0', meta.className)}>{meta.glyph}</span>
                        <span className="shrink-0 text-fg-comment">{task.id}</span>
                        <span className="text-fg-dim">{task.title}</span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </WindowFrame>
      ))}

      {amendmentsPanel}
      {decisionsPanel}
      {saveForm}
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone?: 'ok' | 'amber';
}) {
  const toneClass =
    tone === 'ok' ? 'text-state-ok' : tone === 'amber' ? 'text-amber-bright' : 'text-fg';
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-fg-comment">{label}</p>
      <p className={cn('mt-1 text-2xl font-medium tabular-nums', toneClass)}>{value}</p>
    </div>
  );
}
