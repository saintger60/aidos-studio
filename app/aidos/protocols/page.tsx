import { loadProtocolIndex } from '@/lib/aidos/protocols';
import { getLocale, getTranslator } from '@/lib/aidos/i18n';
import { WindowFrame } from '@/components/ui/window-frame';
import { ProtocolBrowser } from '@/components/aidos/protocol-browser';
import { RouterTest } from '@/components/aidos/router-test';

export const dynamic = 'force-dynamic';

export default function ProtocolsPage() {
  const index = loadProtocolIndex();
  const locale = getLocale();
  const t = getTranslator(locale);

  // Pre-resolve client labels (Server → Client functions can't cross the boundary)
  const browserLabels = {
    searchPlaceholder: t('protocols.searchPlaceholder'),
    domain: t('protocols.domain'),
    taskType: t('protocols.taskType'),
    allFilter: t('protocols.all'),
    countTemplate: t('protocols.count', { shown: '{shown}', total: '{total}' }),
    noResults: t('protocols.noResults'),
    noFrontmatter: t('protocols.noFrontmatter'),
    triggers: t('protocols.triggers'),
  };

  const routerLabels = {
    title: t('routerTest.title'),
    subtitle: t('routerTest.subtitle'),
    placeholder: t('routerTest.placeholder'),
    submit: t('routerTest.submit'),
    running: t('routerTest.running'),
    noMatches: t('routerTest.noMatches'),
    tokensLabel: t('routerTest.tokensLabel'),
    matchesLabel: t('routerTest.matchesLabel'),
    validation: t('routerTest.validation'),
  };

  return (
    <div className="space-y-4">
      <WindowFrame title="router-test.sh" status="interactive" statusTone="ok">
        <RouterTest labels={routerLabels} />
      </WindowFrame>

      <WindowFrame
        title="protocol-library.json"
        status={`${index.totalCount} loaded`}
        statusTone={index.totalCount > 0 ? 'ok' : 'neutral'}
      >
        <p className="mb-3 text-[11px] text-fg-comment">{t('protocols.subtitle')}</p>
        {index.totalCount === 0 ? (
          <div className="py-8 text-center">
            <p className="text-3xl text-amber-dim">protocols/</p>
            <p className="mt-2 text-xs text-fg-comment">
              {'// .aidos/ altında hiç .md dosyası yok — aidos init / aidos-adopt çalıştır'}
            </p>
          </div>
        ) : (
          <ProtocolBrowser index={index} labels={browserLabels} />
        )}
      </WindowFrame>
    </div>
  );
}
