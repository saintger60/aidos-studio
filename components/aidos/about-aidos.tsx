import type { Translator } from '@/lib/aidos/i18n';
import { WindowFrame } from '@/components/ui/window-frame';

interface AboutAidosProps {
  t: Translator;
}

/**
 * "What is AIDOS?" section, rendered GitHub-README-style inside a
 * terminal window frame. Content is sourced from the i18n dictionary
 * so it follows the current locale.
 */
export function AboutAidos({ t }: AboutAidosProps) {
  return (
    <WindowFrame title={t('about.title')} status="docs" statusTone="neutral">
      <p className="max-w-3xl text-sm leading-relaxed text-fg-dim">{t('about.intro')}</p>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Pillar
          number="01"
          title={t('about.pillar1.title')}
          body={t('about.pillar1.body')}
        />
        <Pillar
          number="02"
          title={t('about.pillar2.title')}
          body={t('about.pillar2.body')}
        />
        <Pillar
          number="03"
          title={t('about.pillar3.title')}
          body={t('about.pillar3.body')}
        />
      </div>

      <div className="mt-6 border-t border-border pt-4">
        <p className="text-[11px] text-fg-comment">{t('about.whereStored')}</p>
        <ul className="mt-2 grid gap-1.5 text-xs md:grid-cols-2">
          <StoredRow path="aidos.config.json" label={t('about.stored.config')} />
          <StoredRow path=".aidos/*.md" label={t('about.stored.protocols')} />
          <StoredRow path=".aidos/session-state.json" label={t('about.stored.session')} />
          <StoredRow path=".aidos/plan.json" label={t('about.stored.plan')} />
          <StoredRow path=".aidos/settings.json" label={t('about.stored.settings')} />
        </ul>
      </div>

      <p className="mt-5 text-[11px] text-fg-comment">{t('about.footer')}</p>
    </WindowFrame>
  );
}

function Pillar({ number, title, body }: { number: string; title: string; body: string }) {
  return (
    <div className="rounded-panel border border-border bg-bg/60 p-4">
      <p className="text-[10px] font-medium tracking-wider text-amber">{number}</p>
      <h3 className="mt-1 text-sm text-fg">{title}</h3>
      <p className="mt-2 text-[11px] leading-relaxed text-fg-dim">{body}</p>
    </div>
  );
}

function StoredRow({ path, label }: { path: string; label: string }) {
  return (
    <li className="flex items-baseline gap-2">
      <span className="text-syntax-string">&apos;{path}&apos;</span>
      <span className="text-syntax-punct">→</span>
      <span className="text-fg-dim">{label}</span>
    </li>
  );
}
