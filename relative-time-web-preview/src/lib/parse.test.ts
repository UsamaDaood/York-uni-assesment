import { describe, expect, it } from 'vitest';
import { ParseError, evaluate, parse, parseBaseTime, scan } from './parse';
import { EDGE_CHECKS, SPEC_CHECKS, runCheck } from './checks';

const NOW = new Date('2025-01-08T09:00:00.000Z');
const iso = (expr: string, now: Date = NOW) => parse(expr, now).toISOString();

describe('parse: spec examples', () => {
  it('now()+1d', () => expect(iso('now()+1d')).toBe('2025-01-09T09:00:00.000Z'));
  it('now()+8d', () => expect(iso('now()+8d')).toBe('2025-01-16T09:00:00.000Z'));
  it('now()+10d+12h', () => expect(iso('now()+10d+12h')).toBe('2025-01-18T21:00:00.000Z'));
  it('now()-2d+12h', () => expect(iso('now()-2d+12h')).toBe('2025-01-06T21:00:00.000Z'));
});

describe('parse: behaviour', () => {
  it('bare now() returns the given time', () => {
    expect(iso('now()')).toBe(NOW.toISOString());
  });

  it('supports every unit', () => {
    expect(iso('now()+30s')).toBe('2025-01-08T09:00:30.000Z');
    expect(iso('now()+90m')).toBe('2025-01-08T10:30:00.000Z');
    expect(iso('now()-9h')).toBe('2025-01-08T00:00:00.000Z');
    expect(iso('now()+1d')).toBe('2025-01-09T09:00:00.000Z');
    expect(iso('now()+1mon')).toBe('2025-02-08T09:00:00.000Z');
    expect(iso('now()+1y')).toBe('2026-01-08T09:00:00.000Z');
  });

  it('keeps mon and m apart', () => {
    expect(iso('now()+1m')).toBe('2025-01-08T09:01:00.000Z');
    expect(iso('now()+1mon+1m')).toBe('2025-02-08T09:01:00.000Z');
  });

  it('clamps month ends and leap days', () => {
    expect(iso('now()+1mon', new Date('2025-01-31T09:00:00.000Z'))).toBe('2025-02-28T09:00:00.000Z');
    expect(iso('now()+1y', new Date('2024-02-29T00:00:00.000Z'))).toBe('2025-02-28T00:00:00.000Z');
  });

  it('rolls over year boundaries', () => {
    expect(iso('now()+13mon')).toBe('2026-02-08T09:00:00.000Z');
    expect(iso('now()-9mon')).toBe('2024-04-08T09:00:00.000Z');
  });

  it('is unaffected by daylight saving (pure UTC)', () => {
    expect(iso('now()+1d', new Date('2025-03-08T12:00:00.000Z'))).toBe('2025-03-09T12:00:00.000Z');
  });

  it('uses the real clock by default', () => {
    const before = Date.now();
    const t = parse('now()').getTime();
    expect(t).toBeGreaterThanOrEqual(before);
    expect(t).toBeLessThanOrEqual(Date.now());
  });

  it('does not mutate the date it is given', () => {
    const now = new Date(NOW.getTime());
    parse('now()+5d', now);
    expect(now.getTime()).toBe(NOW.getTime());
  });
});

describe('parse: invalid input', () => {
  const bad = [
    '',
    'now',
    'now()+',
    'now()+d',
    'now()1d',
    'now()+1x',
    'now()+1.5d',
    'later()+1d',
    'now()+1d+',
    'now()++1d',
    'now() + 1d',
    ' now()+1d',
    'now()+1d junk',
    'NOW()+1d',
    'now()+1D',
    '+1d',
  ];
  for (const expr of bad) {
    it(`rejects ${JSON.stringify(expr)}`, () => {
      expect(() => parse(expr, NOW)).toThrow(ParseError);
    });
  }

  it('rejects results outside the supported date range', () => {
    expect(() => parse('now()+999999999999d', NOW)).toThrow(/outside the supported range/);
  });

  it('rejects numbers beyond safe integer range', () => {
    expect(() => parse('now()+99999999999999999999d', NOW)).toThrow(/too large/);
  });
});

describe('scan: error positions', () => {
  const issueOf = (expr: string) => {
    const r = scan(expr);
    if (r.ok) throw new Error('expected an issue');
    return r.issue;
  };

  it('points at the unknown unit', () => {
    const i = issueOf('now()+1x');
    expect(i.message).toMatch(/Unknown unit "x"/);
    expect([i.start, i.end]).toEqual([7, 8]);
  });

  it('points at a space', () => {
    const i = issueOf('now() +1d');
    expect(i.message).toMatch(/Spaces/);
    expect([i.start, i.end]).toEqual([5, 6]);
  });

  it('points just past the end for a trailing operator', () => {
    const i = issueOf('now()+1d+');
    expect(i.start).toBe(9);
  });

  it('points at the decimal point', () => {
    const i = issueOf('now()+1.5d');
    expect(i.message).toMatch(/whole numbers/);
    expect(i.start).toBe(7);
  });

  it('suggests the lowercase unit', () => {
    expect(issueOf('now()+1D').message).toMatch(/Use "d"/);
  });

  it('returns segments with their positions for valid input', () => {
    const r = scan('now()+10d-2h');
    if (!r.ok) throw new Error('should be valid');
    expect(r.segments).toEqual([
      { op: '+', amount: 10, unit: 'd', start: 5, end: 9 },
      { op: '-', amount: 2, unit: 'h', start: 9, end: 12 },
    ]);
  });
});

describe('evaluate', () => {
  it('records the date after every step', () => {
    const r = scan('now()+1d+12h');
    if (!r.ok) throw new Error('should be valid');
    const e = evaluate(NOW, r.segments);
    if (!e.ok) throw new Error('should evaluate');
    expect(e.steps.map((s) => s.date.toISOString())).toEqual([
      '2025-01-09T09:00:00.000Z',
      '2025-01-09T21:00:00.000Z',
    ]);
  });
});

describe('parseBaseTime', () => {
  it('reads full ISO, short forms and date-only as UTC', () => {
    const iso = (s: string) => {
      const r = parseBaseTime(s);
      return r.ok ? r.date.toISOString() : r.message;
    };
    expect(iso('2025-01-08T09:00:00.000Z')).toBe('2025-01-08T09:00:00.000Z');
    expect(iso('2025-01-08T09:00')).toBe('2025-01-08T09:00:00.000Z');
    expect(iso('2025-01-08 09:30:15')).toBe('2025-01-08T09:30:15.000Z');
    expect(iso('2025-01-08')).toBe('2025-01-08T00:00:00.000Z');
    expect(iso('2025-01-08T09:00:00.5Z')).toBe('2025-01-08T09:00:00.500Z');
  });

  it('rejects impossible and malformed values', () => {
    expect(parseBaseTime('2025-02-30').ok).toBe(false);
    expect(parseBaseTime('2025-13-01').ok).toBe(false);
    expect(parseBaseTime('2025-01-08T25:00').ok).toBe(false);
    expect(parseBaseTime('tomorrow').ok).toBe(false);
    expect(parseBaseTime('').ok).toBe(false);
  });
});

describe('built-in checks used by the UI', () => {
  for (const check of [...SPEC_CHECKS, ...EDGE_CHECKS]) {
    it(`${check.expression} ${check.note ?? ''}`.trim(), () => {
      const r = runCheck(check);
      expect(r.actual).toBe(check.expected);
      expect(r.pass).toBe(true);
    });
  }
});
