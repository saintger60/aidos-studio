import { detectServices } from '@/lib/aidos/services';
import { detectApiRoutes } from '@/lib/aidos/api-routes';
import { loadProjectMeta } from '@/lib/aidos/project-meta';
import { loadContextMap } from '@/lib/aidos/context-map';
import { loadLastQualityScore } from '@/lib/aidos/quality-score';
import { getLocale, getTranslator } from '@/lib/aidos/i18n';
import { WindowFrame } from '@/components/ui/window-frame';
import { ServiceGrid } from '@/components/aidos/service-grid';
import { ApiRouteList } from '@/components/aidos/api-route-list';
import { ScriptList } from '@/components/aidos/script-list';
import { AboutAidos } from '@/components/aidos/about-aidos';
import { ArchitectureDiagram } from '@/components/aidos/architecture-diagram';
import { QualityScoreGauge } from '@/components/aidos/quality-score-gauge';
import { QualityScoreRunner } from '@/components/aidos/quality-score-runner';

export const dynamic = 'force-dynamic';

export default function OverviewPage() {
  const meta = loadProjectMeta();
  const services = detectServices();
  const routes = detectApiRoutes();
  const contextMap = loadContextMap();
  const qualityScore = loadLastQualityScore();
  const locale = getLocale();
  const t = getTranslator(locale);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <WindowFrame
          title="architecture.graph"
          status={`${contextMap.fileCount} files`}
          statusTone="neutral"
        >
          <ArchitectureDiagram contextMap={contextMap} t={t} />
        </WindowFrame>

        <WindowFrame
          title="quality-score.json"
          status={qualityScore.score !== null ? `${qualityScore.score}/100` : 'idle'}
          statusTone={
            qualityScore.score === null
              ? 'neutral'
              : qualityScore.score >= 75
                ? 'ok'
                : qualityScore.score >= 50
                  ? 'warn'
                  : 'err'
          }
        >
          <QualityScoreGauge data={qualityScore} t={t} />
          <div className="mt-4 border-t border-border pt-4">
            <QualityScoreRunner
              labels={{
                run: t('quality.actions.run'),
                running: t('quality.actions.running'),
              }}
            />
          </div>
        </WindowFrame>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <WindowFrame
          title="services.detect"
          status={t('overview.services.count', { n: services.length })}
          statusTone={services.some((s) => !s.envConfigured) ? 'warn' : 'ok'}
          className="lg:col-span-2"
        >
          {services.length === 0 ? (
            <p className="text-xs text-fg-comment">{t('overview.services.none')}</p>
          ) : (
            <ServiceGrid services={services} />
          )}
        </WindowFrame>

        <WindowFrame
          title="api/"
          status={t('overview.api.count', { n: routes.length })}
          statusTone="neutral"
          contentClassName="p-5"
        >
          {routes.length === 0 ? (
            <p className="text-xs text-fg-comment">{t('overview.api.none')}</p>
          ) : (
            <ApiRouteList routes={routes} />
          )}
        </WindowFrame>

        <WindowFrame
          title="scripts.sh"
          status="npm"
          statusTone="neutral"
          contentClassName="p-5"
          className="lg:col-span-3"
        >
          {Object.keys(meta.scripts).length === 0 ? (
            <p className="text-xs text-fg-comment">{t('overview.scripts.none')}</p>
          ) : (
            <ScriptList scripts={meta.scripts} />
          )}
        </WindowFrame>
      </div>

      <AboutAidos t={t} />
    </div>
  );
}
