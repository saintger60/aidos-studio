import { NextRequest, NextResponse } from 'next/server';
import { LOCALE_COOKIE, LOCALES } from '@/lib/aidos/i18n';

/**
 * Sets the aidos-locale cookie so Server Components on the next render
 * pick up the new language. The client reloads after calling this.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const locale = body?.locale;
  if (!LOCALES.includes(locale)) {
    return NextResponse.json({ error: 'Invalid locale' }, { status: 400 });
  }

  const res = NextResponse.json({ ok: true, locale });
  res.cookies.set(LOCALE_COOKIE, locale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
  return res;
}
