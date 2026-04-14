import { describe, it, expect, afterEach } from 'vitest';
import { getProjectCwd } from '@/lib/aidos/cwd';

const ORIGINAL_ENV = process.env.AIDOS_PROJECT_CWD;

afterEach(() => {
  if (ORIGINAL_ENV === undefined) delete process.env.AIDOS_PROJECT_CWD;
  else process.env.AIDOS_PROJECT_CWD = ORIGINAL_ENV;
});

describe('getProjectCwd', () => {
  it('falls back to process.cwd() when env var unset', () => {
    delete process.env.AIDOS_PROJECT_CWD;
    expect(getProjectCwd()).toBe(process.cwd());
  });

  it('returns AIDOS_PROJECT_CWD when set', () => {
    process.env.AIDOS_PROJECT_CWD = '/tmp/some-other-project';
    expect(getProjectCwd()).toBe('/tmp/some-other-project');
  });

  it('treats empty string as unset', () => {
    process.env.AIDOS_PROJECT_CWD = '';
    expect(getProjectCwd()).toBe(process.cwd());
  });
});
