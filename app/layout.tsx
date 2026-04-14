import type { Metadata } from 'next';
import { JetBrains_Mono } from 'next/font/google';
import { isProduction } from '@/lib/env';
import './globals.css';

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: {
    default: 'AIDOS Studio',
    template: `%s | AIDOS Studio`,
  },
  description: 'AIDeveloperOS local command center — deterministic governance, zero-token routing, terminal-first.',
  robots: {
    index: isProduction,
    follow: isProduction,
  },
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="tr" className={jetbrains.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-bg font-mono text-fg antialiased">{children}</body>
    </html>
  );
}
