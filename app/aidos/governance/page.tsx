import { loadGateHistory } from '@/lib/aidos/gate-history';
import { loadLastViolations } from '@/lib/aidos/violations';
import { loadEnvDrift } from '@/lib/aidos/env-drift';
import { loadLastSecretScan } from '@/lib/aidos/secret-scan';
import { getLocale, getTranslator } from '@/lib/aidos/i18n';
import { WindowFrame } from '@/components/ui/window-frame';
import { GateHistoryChart } from '@/components/aidos/gate-history-chart';
import { ViolationList } from '@/components/aidos/violation-list';
import { GovernanceActions } from '@/components/aidos/governance-actions';
import { EnvDriftTable } from '@/components/aidos/env-drift-table';
import { SecretScanResult } from '@/components/aidos/secret-scan-result';
import { ViolationHeatmap } from '@/components/aidos/violation-heatmap';

export const dynamic = 'force-dynamic';

export default function GovernancePage() {
  const history = loadGateHistory();
  const violations = loadLastViolations();
  const envDrift = loadEnvDrift();
  const secretScan = loadLastSecretScan();
  const locale = getLocale();
  const t = getTranslator(locale);

  const hasAnyGateRun = history.totalRuns > 0;
  const passRatePct = Math.round(history.passRate * 100);
  const envDriftStatus = envDrift.clean
    ? t('envDrift.status.clean')
    : t('envDrift.status.dirty', {
        n: envDrift.missing.length + envDrift.extra.length,
      });

  return (
    <div className="space-y-4">
      <WindowFrame
        title="gate-history.json"
        status={
          hasAnyGateRun
            ? `${passRatePct}% · ${history.totalRuns}`
            : t('governance.empty.title')
        }
        statusTone={hasAnyGateRun ? (passRatePct >= 80 ? 'ok' : passRatePct >= 50 ? 'warn' : 'err') : 'neutral'}
      >
        {hasAnyGateRun ? (
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-4">
              <HeadlineStat
                label={t('governance.history.passRate')}
                value={`${passRatePct}%`}
                tone={passRatePct >= 80 ? 'ok' : passRatePct >= 50 ? 'warn' : 'err'}
              />
              <HeadlineStat
                label={t('governance.history.runs', { n: history.totalRuns })}
                value={history.totalRuns}
              />
              <HeadlineStat
                label={t('governance.history.avgDuration')}
                value={`${(history.avgDurationMs / 1000).toFixed(1)}s`}
              />
              <HeadlineStat
                label={t('governance.history.lastRun')}
                value={history.lastRun?.result ?? '—'}
                tone={
                  history.lastRun?.result === 'PASS'
                    ? 'ok'
                    : history.lastRun?.result === 'FAIL'
                      ? 'err'
                      : 'warn'
                }
              />
            </div>

            <GateHistoryChart history={history} />

            {history.failingSteps.length > 0 && (
              <div>
                <p className="mb-2 text-[10px] uppercase tracking-wider text-fg-comment">
                  {t('governance.failingSteps.title')}
                </p>
                <ul className="space-y-1 text-xs">
                  {history.failingSteps.map((f) => (
                    <li key={f.step} className="flex justify-between text-fg-dim">
                      <span>{f.step}</span>
                      <span className="text-state-err tabular-nums">
                        {f.failCount}× failed
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="py-8 text-center">
            <p className="text-sm text-fg">{t('governance.empty.title')}</p>
            <p className="mt-2 text-xs text-fg-comment">{t('governance.empty.body')}</p>
          </div>
        )}
      </WindowFrame>

      <WindowFrame
        title="last-violations.json"
        status={violations.capturedAt ? violations.result ?? 'done' : ''}
        statusTone={
          violations.result === 'PASS' ? 'ok' : violations.result === 'FAIL' ? 'err' : 'neutral'
        }
      >
        <ViolationList data={violations} t={t} hasAnyGateRun={hasAnyGateRun} />
      </WindowFrame>

      {violations.totalCount > 0 && (
        <WindowFrame
          title="violation-heatmap.svg"
          status={`${Object.keys(
            violations.violations.reduce<Record<string, boolean>>((acc, v) => {
              acc[v.file] = true;
              return acc;
            }, {})
          ).length} files`}
          statusTone="warn"
        >
          <ViolationHeatmap data={violations} t={t} />
        </WindowFrame>
      )}

      <WindowFrame title="actions.sh" status="actions" statusTone="neutral">
        <GovernanceActions
          labels={{
            runGate: t('governance.actions.runGate'),
            runDoctor: t('governance.actions.runDoctor'),
            scanSecrets: t('governance.actions.scanSecrets'),
            running: t('governance.actions.running'),
          }}
        />
      </WindowFrame>

      <div className="grid gap-4 md:grid-cols-2">
        <WindowFrame
          title=".env.drift"
          status={envDriftStatus}
          statusTone={envDrift.clean ? 'ok' : 'warn'}
        >
          <EnvDriftTable drift={envDrift} t={t} />
        </WindowFrame>

        <WindowFrame
          title="last-secret-scan.json"
          status={
            !secretScan.capturedAt
              ? ''
              : secretScan.clean
                ? 'clean'
                : `${secretScan.findings.length} finding${secretScan.findings.length === 1 ? '' : 's'}`
          }
          statusTone={
            !secretScan.capturedAt ? 'neutral' : secretScan.clean ? 'ok' : 'err'
          }
        >
          <SecretScanResult scan={secretScan} t={t} />
        </WindowFrame>
      </div>
    </div>
  );
}

function HeadlineStat({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string | number;
  tone?: 'ok' | 'warn' | 'err' | 'neutral';
}) {
  const toneClass = {
    ok: 'text-state-ok',
    warn: 'text-state-warn',
    err: 'text-state-err',
    neutral: 'text-fg',
  }[tone];
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-fg-comment">{label}</p>
      <p className={`mt-1 text-2xl font-medium tabular-nums ${toneClass}`}>{value}</p>
    </div>
  );
}
