import { describe, expect, it } from 'vitest';
import { formatLocal, formatUtc } from './format';

describe('format', () => {
  it('formats UTC with a date, a time and the word UTC', () => {
    expect(formatUtc(new Date('2026-11-09T11:41:03.250Z'))).toBe('2026-11-09 11:41:03 UTC');
  });

  it('formats local time without falling back to Date.toString()', () => {
    const text = formatLocal(new Date('2026-11-09T11:41:03.000Z'));
    expect(text).toContain('2026');
    // Date.toString() adds a long zone name in brackets, which means the fallback was used.
    expect(text).not.toMatch(/\(.+\)/);
  });
});
