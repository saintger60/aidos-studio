import type { Translator } from './i18n';

/**
 * Convert an ISO timestamp to a short localized "X ago" string.
 * Returns empty string if the input is null or unparseable.
 */
export function relativeTime(iso: string | null, t: Translator): string {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const diffMs = Date.now() - then;
  const s = Math.floor(diffMs / 1000);
  if (s < 5) return t('strip.ago.now');
  if (s < 60) return t('strip.ago.seconds', { n: s });
  const m = Math.floor(s / 60);
  if (m < 60) return t('strip.ago.minutes', { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return t('strip.ago.hours', { n: h });
  const d = Math.floor(h / 24);
  return t('strip.ago.days', { n: d });
}
