import type { ProjectMeta } from '@/lib/aidos/project-meta';
import type { Translator } from '@/lib/aidos/i18n';
import { WindowFrame } from '@/components/ui/window-frame';
import { CliPrompt } from '@/components/ui/cli-prompt';
import { CodeStat } from '@/components/ui/code-stat';

interface ProjectHeroProps {
  meta: ProjectMeta;
  t: Translator;
}

/**
 * Top-of-panel project card. Pulls title + description from README.md
 * first, falls back to package.json. Always shows stack info as code stats.
 */
export function ProjectHero({ meta, t }: ProjectHeroProps) {
  const title = meta.readmeTitle ?? meta.name;
  const tagline = meta.readmeExcerpt ?? meta.description ?? t('hero.noReadme');

  return (
    <WindowFrame
      title={`~/${meta.name}/aidos.tsx`}
      status="live"
      statusTone="ok"
      contentClassName="p-6 md:p-8"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="text-[11px] text-fg-comment">{t('hero.tagline')}</p>
          <h1 className="mt-1 text-3xl font-medium leading-tight tracking-tight md:text-4xl">
            <CliPrompt symbol=">" blink tone="amber">
              {title}
            </CliPrompt>
          </h1>
          <p className="mt-3 max-w-2xl text-xs leading-relaxed text-fg-dim md:text-sm">
            {tagline}
          </p>

          <div className="mt-5 space-y-2">
            <CodeStat name={t('hero.framework')} value={meta.framework} />
            <CodeStat name={t('hero.language')} value={meta.language} />
            {meta.adapter && <CodeStat name={t('hero.adapter')} value={meta.adapter} />}
            {meta.preset && <CodeStat name={t('hero.preset')} value={meta.preset} />}
            <CodeStat name={t('hero.version')} value={meta.version} />
          </div>
        </div>

        <div className="min-w-0">
          {meta.readmeSections.length > 0 ? (
            <ReadmeSections sections={meta.readmeSections} />
          ) : (
            <EmptyReadme t={t} />
          )}
        </div>
      </div>
    </WindowFrame>
  );
}

function ReadmeSections({
  sections,
}: {
  sections: ProjectMeta['readmeSections'];
}) {
  return (
    <div className="rounded-panel border border-border bg-bg/60 p-4">
      <div className="mb-2 flex items-center gap-2 text-[10px] text-fg-comment">
        <span className="text-amber">#</span>
        <span>README.md</span>
      </div>
      <dl className="space-y-3 text-xs">
        {sections.map((s) => (
          <div key={s.heading}>
            <dt className="text-amber-bright">## {s.heading}</dt>
            <dd className="mt-0.5 text-fg-dim">{s.body}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function EmptyReadme({ t }: { t: Translator }) {
  return (
    <div className="rounded-panel border border-dashed border-border bg-bg/60 p-6 text-center">
      <p className="text-3xl text-amber-dim">README.md</p>
      <p className="mt-2 text-[11px] text-fg-comment">{t('empty.readme')}</p>
    </div>
  );
}
