import Link from 'next/link';
import { TrafficLights } from './ui/traffic-lights';
import { LanguageToggle } from './aidos/language-toggle';
import { getLocale } from '@/lib/aidos/i18n';

/**
 * Top bar for the AIDOS panel. Kept intentionally sparse — the real
 * navigation lives in the per-page <TabNav>. Here we only show:
 *   - The project breadcrumb (clickable, returns to panel root)
 *   - The language toggle
 *
 * Any future globals (theme, help) go here so the tab nav stays focused.
 */
export function StudioHeader() {
  const locale = getLocale();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-6 py-3">
        <Link
          href="/aidos"
          className="flex items-center gap-3 text-xs text-fg-dim hover:text-fg"
          aria-label="AIDOS panel"
        >
          <TrafficLights />
          <span className="font-medium">
            ~/aidos-panel
            <span className="ml-0.5 inline-block h-[1em] w-[0.5em] animate-cursor-blink bg-amber-bright align-text-bottom" />
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <a
            href="https://github.com/saintger60/AIDeveloperOS"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-pill border border-border px-3 py-1 text-2xs text-fg-dim hover:border-border-strong hover:text-fg"
          >
            [ github ]
          </a>
          <LanguageToggle current={locale} />
        </div>
      </div>
    </header>
  );
}
