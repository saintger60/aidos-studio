import { NextResponse } from 'next/server';
import { env } from '@/lib/env';

interface HealthCheckResponse {
  status: 'ok' | 'degraded' | 'down';
  version: string;
  timestamp: string;
  uptime: number;
  environment: string;
}

// npm_package_version is Node-internal, not user env; safe to read here.
const appVersion = process.env['npm_package_version'] ?? '0.0.0';

export async function GET(): Promise<NextResponse<HealthCheckResponse>> {
  const response: HealthCheckResponse = {
    status: 'ok',
    version: appVersion,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: env.NODE_ENV,
  };

  return NextResponse.json(response, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}
