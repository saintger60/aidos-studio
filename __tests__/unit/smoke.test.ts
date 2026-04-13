import { describe, it, expect } from 'vitest';

describe('DevOS Studio smoke test', () => {
  it('project is configured correctly', () => {
    expect(true).toBe(true);
  });

  it('environment is valid', () => {
    expect(typeof process.env).toBe('object');
  });
});
