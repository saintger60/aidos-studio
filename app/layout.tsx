import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { isProduction } from '@/lib/env';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: {
    default: 'DevOS Studio',
    template: `%s | DevOS Studio`,
  },
  description: 'DevOS Studio application',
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
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>{children}</body>
    </html>
  );
}
