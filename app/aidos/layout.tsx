import type { Metadata } from 'next';
import { StudioHeader } from '@/components/studio-header';
import { TabNav } from '@/components/aidos/tab-nav';
import { ProjectHero } from '@/components/aidos/project-hero';
import { SessionStatusStrip } from '@/components/aidos/session-status-strip';
import { loadProjectMeta } from '@/lib/aidos/project-meta';
import { loadSessionSummary } from '@/lib/aidos/session-summary';
import { getLocale, getTranslator } from '@/lib/aidos/i18n';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'AIDOS Panel',
};

export default function AidosLayout({ children }: { children: React.ReactNode }) {
  const meta = loadProjectMeta();
  const summary = loadSessionSummary();
  const locale = getLocale();
  const t = getTranslator(locale);

  return (
    <div className="min-h-screen bg-bg text-fg">
      <StudioHeader />
      <SessionStatusStrip summary={summary} t={t} />
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        <ProjectHero meta={meta} t={t} />
        <TabNav locale={locale} />
        <div>{children}</div>
      </main>
    </div>
  );
}
