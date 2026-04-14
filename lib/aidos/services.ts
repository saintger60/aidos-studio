import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { getProjectCwd } from './cwd';

type ServiceCategory =
  | 'auth'
  | 'payments'
  | 'database'
  | 'email'
  | 'ai'
  | 'monitoring'
  | 'storage'
  | 'realtime'
  | 'analytics';

interface ServiceDefinition {
  id: string;
  name: string;
  category: ServiceCategory;
  detect: string[];
  envVars?: string[];
}

const SERVICE_REGISTRY: ServiceDefinition[] = [
  { id: 'supabase', name: 'Supabase', category: 'database', detect: ['@supabase/supabase-js', '@supabase/ssr'], envVars: ['SUPABASE_URL', 'SUPABASE_ANON_KEY'] },
  { id: 'postgres', name: 'PostgreSQL', category: 'database', detect: ['pg', 'postgres', '@neondatabase/serverless'] },
  { id: 'drizzle', name: 'Drizzle ORM', category: 'database', detect: ['drizzle-orm'] },
  { id: 'prisma', name: 'Prisma', category: 'database', detect: ['prisma', '@prisma/client'] },
  { id: 'redis', name: 'Redis', category: 'database', detect: ['ioredis', 'redis', '@upstash/redis'] },
  { id: 'mongodb', name: 'MongoDB', category: 'database', detect: ['mongodb', 'mongoose'] },
  { id: 'stripe', name: 'Stripe', category: 'payments', detect: ['stripe', '@stripe/stripe-js'], envVars: ['STRIPE_SECRET_KEY'] },
  { id: 'iyzico', name: 'Iyzico', category: 'payments', detect: ['iyzipay'] },
  { id: 'paddle', name: 'Paddle', category: 'payments', detect: ['@paddle/paddle-node-sdk'] },
  { id: 'sendgrid', name: 'SendGrid', category: 'email', detect: ['@sendgrid/mail'] },
  { id: 'resend', name: 'Resend', category: 'email', detect: ['resend'] },
  { id: 'postmark', name: 'Postmark', category: 'email', detect: ['postmark'] },
  { id: 'openai', name: 'OpenAI', category: 'ai', detect: ['openai'], envVars: ['OPENAI_API_KEY'] },
  { id: 'anthropic', name: 'Anthropic', category: 'ai', detect: ['@anthropic-ai/sdk'], envVars: ['ANTHROPIC_API_KEY'] },
  { id: 'langchain', name: 'LangChain', category: 'ai', detect: ['langchain', '@langchain/core'] },
  { id: 'clerk', name: 'Clerk', category: 'auth', detect: ['@clerk/nextjs', '@clerk/clerk-sdk-node'] },
  { id: 'auth0', name: 'Auth0', category: 'auth', detect: ['@auth0/nextjs-auth0'] },
  { id: 'nextauth', name: 'NextAuth', category: 'auth', detect: ['next-auth'] },
  { id: 'better-auth', name: 'Better Auth', category: 'auth', detect: ['better-auth'] },
  { id: 'sentry', name: 'Sentry', category: 'monitoring', detect: ['@sentry/nextjs', '@sentry/node'] },
  { id: 'datadog', name: 'Datadog', category: 'monitoring', detect: ['dd-trace', '@datadog/browser-rum'] },
  { id: 'posthog', name: 'PostHog', category: 'analytics', detect: ['posthog-js', 'posthog-node'] },
  { id: 'plausible', name: 'Plausible', category: 'analytics', detect: ['next-plausible'] },
  { id: 's3', name: 'AWS S3', category: 'storage', detect: ['@aws-sdk/client-s3'] },
  { id: 'cloudinary', name: 'Cloudinary', category: 'storage', detect: ['cloudinary', 'next-cloudinary'] },
  { id: 'uploadthing', name: 'UploadThing', category: 'storage', detect: ['uploadthing', '@uploadthing/react'] },
  { id: 'pusher', name: 'Pusher', category: 'realtime', detect: ['pusher', 'pusher-js'] },
  { id: 'ably', name: 'Ably', category: 'realtime', detect: ['ably'] },
];

export interface DetectedService {
  id: string;
  name: string;
  category: ServiceCategory;
  version: string;
  envConfigured: boolean;
  missingEnvVars: string[];
}

export function detectServices(cwd: string = getProjectCwd()): DetectedService[] {
  const pkg = readJson(join(cwd, 'package.json'));
  if (!pkg) return [];
  const allDeps: Record<string, string> = {
    ...(pkg.dependencies ?? {}),
    ...(pkg.devDependencies ?? {}),
  };
  const envPresent = readEnvVarNames(cwd);

  const detected: DetectedService[] = [];
  for (const svc of SERVICE_REGISTRY) {
    const match = svc.detect.find((d) => d in allDeps);
    if (!match) continue;
    const version = allDeps[match].replace(/^[\^~]/, '');
    const missing = (svc.envVars ?? []).filter((v) => !envPresent.has(v));
    detected.push({
      id: svc.id,
      name: svc.name,
      category: svc.category,
      version,
      envConfigured: missing.length === 0,
      missingEnvVars: missing,
    });
  }
  return detected;
}

function readJson(path: string): Record<string, any> | null {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return null;
  }
}

function readEnvVarNames(cwd: string): Set<string> {
  const names = new Set<string>();
  for (const file of ['.env', '.env.local', '.env.example']) {
    const path = join(cwd, file);
    if (!existsSync(path)) continue;
    try {
      const lines = readFileSync(path, 'utf-8').split('\n');
      for (const line of lines) {
        const m = line.match(/^([A-Z_][A-Z0-9_]*)\s*=/);
        if (m) names.add(m[1]);
      }
    } catch {
      // ignore unreadable env files
    }
  }
  return names;
}
