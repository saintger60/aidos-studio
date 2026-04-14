import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// AIDOS Studio runs locally. Auth is deferred to Phase 3 (cloud companion).
// For now, all routes are public — no session guard. Security headers still
// applied via next.config.js (CSP + HSTS + X-Frame-Options etc).
const PUBLIC_ROUTES = new Set([
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/api/auth/login',
  '/api/auth/register',
  '/api/health',
]);

// Routes that authenticated users should NOT visit (e.g. login page)
const AUTH_ROUTES = new Set(['/login', '/register', '/forgot-password']);

function isPublicRoute(pathname: string): boolean {
  if (PUBLIC_ROUTES.has(pathname)) return true;
  // Dynamic project detail routes are public in local mode
  if (pathname.startsWith('/project/')) return true;
  // AIDOS per-project panel — always public, reads local fs only
  if (pathname === '/aidos' || pathname.startsWith('/aidos/')) return true;
  if (pathname.startsWith('/api/')) return true;
  // Allow Next.js internals and static files
  if (pathname.startsWith('/_next/') || pathname.startsWith('/favicon')) {
    return true;
  }
  return false;
}

function getSessionToken(request: NextRequest): string | undefined {
  return (
    request.cookies.get('session-token')?.value ??
    request.headers.get('authorization')?.replace('Bearer ', '')
  );
}

export function middleware(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const token = getSessionToken(request);
  const isAuthenticated = Boolean(token);

  // Redirect authenticated users away from auth pages
  if (isAuthenticated && AUTH_ROUTES.has(pathname)) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Redirect unauthenticated users to login
  if (!isAuthenticated && !isPublicRoute(pathname)) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const response = NextResponse.next();

  // Security headers
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()'
  );

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     * - _next/static (static files)
     * - _next/image (image optimisation)
     * - favicon.ico, sitemap.xml, robots.txt
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
};
