import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { loadEnvDrift } from '@/lib/aidos/env-drift';

let dir: string;

beforeEach(() => {
  dir = join(tmpdir(), `aidos-env-test-${Date.now()}-${Math.random()}`);
  mkdirSync(dir, { recursive: true });
});

afterEach(() => {
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
});

function writeEnv(name: string, lines: string[]) {
  writeFileSync(join(dir, name), lines.join('\n'));
}

describe('loadEnvDrift', () => {
  it('no example + no env → empty clean state', () => {
    const d = loadEnvDrift(dir);
    expect(d.hasExample).toBe(false);
    expect(d.required).toEqual([]);
    expect(d.present).toEqual([]);
    expect(d.clean).toBe(true);
  });

  it('example exists, env matches perfectly → clean', () => {
    writeEnv('.env.example', ['DATABASE_URL=', 'STRIPE_KEY=']);
    writeEnv('.env', ['DATABASE_URL=postgres://x', 'STRIPE_KEY=sk_test_xxx']);
    const d = loadEnvDrift(dir);
    expect(d.hasExample).toBe(true);
    expect(d.required.sort()).toEqual(['DATABASE_URL', 'STRIPE_KEY']);
    expect(d.missing).toEqual([]);
    expect(d.extra).toEqual([]);
    expect(d.clean).toBe(true);
  });

  it('missing keys: example has keys the env does not', () => {
    writeEnv('.env.example', ['DATABASE_URL=', 'STRIPE_KEY=', 'OPENAI_KEY=']);
    writeEnv('.env', ['DATABASE_URL=x']);
    const d = loadEnvDrift(dir);
    expect(d.missing).toEqual(['OPENAI_KEY', 'STRIPE_KEY']);
    expect(d.clean).toBe(false);
  });

  it('extra keys: env has keys not in example', () => {
    writeEnv('.env.example', ['DATABASE_URL=']);
    writeEnv('.env', ['DATABASE_URL=x', 'DEBUG=true', 'FEATURE_FLAG=1']);
    const d = loadEnvDrift(dir);
    expect(d.missing).toEqual([]);
    expect(d.extra).toEqual(['DEBUG', 'FEATURE_FLAG']);
    expect(d.clean).toBe(false);
  });

  it('reads from both .env and .env.local', () => {
    writeEnv('.env.example', ['DATABASE_URL=', 'REDIS_URL=']);
    writeEnv('.env', ['DATABASE_URL=x']);
    writeEnv('.env.local', ['REDIS_URL=y']);
    const d = loadEnvDrift(dir);
    expect(d.missing).toEqual([]);
    expect(d.clean).toBe(true);
  });

  it('ignores commented lines + blank lines', () => {
    writeEnv('.env.example', [
      '# Database',
      'DATABASE_URL=',
      '',
      '# Payments',
      '#STRIPE_KEY=',
      'OPENAI_KEY=',
    ]);
    const d = loadEnvDrift(dir);
    expect(d.required.sort()).toEqual(['DATABASE_URL', 'OPENAI_KEY']);
  });

  it('ignores lowercase keys and malformed lines', () => {
    writeEnv('.env.example', ['lowercase_key=', 'VALID_KEY=', 'not an env line at all']);
    const d = loadEnvDrift(dir);
    expect(d.required).toEqual(['VALID_KEY']);
  });

  it('no example but env present → no drift possible', () => {
    writeEnv('.env', ['DATABASE_URL=x', 'STRIPE_KEY=y']);
    const d = loadEnvDrift(dir);
    expect(d.hasExample).toBe(false);
    expect(d.present).toEqual(['DATABASE_URL', 'STRIPE_KEY']);
    expect(d.clean).toBe(true);
  });
});
