'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/lib/aidos/i18n';
import { cn } from '@/lib/utils';

const TAB_KEYS = ['overview', 'roadmap', 'governance', 'protocols', 'health', 'settings'] as const;

const HREFS: Record<(typeof TAB_KEYS)[number], string> = {
  overview: '/aidos',
  roadmap: '/aidos/roadmap',
  governance: '/aidos/governance',
  protocols: '/aidos/protocols',
  health: '/aidos/health',
  settings: '/aidos/settings',
};

const LABELS: Record<Locale, Record<(typeof TAB_KEYS)[number], string>> = {
  tr: {
    overview: 'özet',
    roadmap: 'yol haritası',
    governance: 'yönetişim',
    protocols: 'protokoller',
    health: 'sistem sağlığı',
    settings: 'ayarlar',
  },
  en: {
    overview: 'overview',
    roadmap: 'roadmap',
    governance: 'governance',
    protocols: 'protocols',
    health: 'health',
    settings: 'settings',
  },
};

export function TabNav({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  return (
    <nav
      className="flex items-center gap-1 border-b border-border"
      aria-label="AIDOS panel tabs"
    >
      {TAB_KEYS.map((key) => {
        const href = HREFS[key];
        const active = href === '/aidos' ? pathname === '/aidos' : pathname.startsWith(href);
        return (
          <Link
            key={key}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              '-mb-px border-b-2 px-4 py-2.5 text-xs transition-colors',
              active
                ? 'border-amber text-amber-bright'
                : 'border-transparent text-fg-dim hover:text-fg'
            )}
          >
            [ {LABELS[locale][key]} ]
          </Link>
        );
      })}
    </nav>
  );
}
