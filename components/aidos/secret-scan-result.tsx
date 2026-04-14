import type { LastSecretScan } from '@/lib/aidos/secret-scan';
import type { Translator } from '@/lib/aidos/i18n';
import { relativeTime } from '@/lib/aidos/relative-time';

interface SecretScanResultProps {
  scan: LastSecretScan;
  t: Translator;
}

export function SecretScanResult({ scan, t }: SecretScanResultProps) {
  if (!scan.capturedAt) {
    return (
      <p className="text-xs text-fg-comment" data-testid="secret-scan-never">
        {t('secretScan.neverRun')}
      </p>
    );
  }

  if (scan.clean) {
    return (
      <div data-testid="secret-scan-clean">
        <p className="text-xs text-state-ok">{t('secretScan.clean')}</p>
        <p className="mt-1 text-[10px] text-fg-comment">
          {t('secretScan.lastRun')}: {relativeTime(scan.capturedAt, t)}
        </p>
      </div>
    );
  }

  return (
    <div data-testid="secret-scan-dirty">
      <p className="text-xs text-state-err">
        {t('secretScan.dirty', { n: scan.findings.length, s: scan.findings.length === 1 ? '' : 's' })}
      </p>
      <ul className="mt-2 space-y-1 text-[11px]">
        {scan.findings.slice(0, 15).map((f, i) => (
          <li key={i} className="truncate font-mono text-fg-dim">
            {f}
          </li>
        ))}
      </ul>
      {scan.findings.length > 15 && (
        <p className="mt-1 text-[10px] text-fg-comment">
          {'// + '}{scan.findings.length - 15}{' more'}
        </p>
      )}
      <p className="mt-2 text-[10px] text-fg-comment">
        {t('secretScan.lastRun')}: {relativeTime(scan.capturedAt, t)}
      </p>
    </div>
  );
}
