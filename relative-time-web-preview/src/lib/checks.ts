import { evaluate, parseBaseTime, scan } from './parse';

/** The time the task description assumes now() returns. */
export const SPEC_BASE = '2025-01-08T09:00:00.000Z';

export interface Check {
  expression: string;
  /** Starting time for this check. Defaults to SPEC_BASE. */
  base?: string;
  expected: string;
  note?: string;
}

export interface CheckResult extends Check {
  actual: string;
  pass: boolean;
}

export const SPEC_CHECKS: Check[] = [
  { expression: 'now()+1d', expected: '2025-01-09T09:00:00.000Z' },
  { expression: 'now()+8d', expected: '2025-01-16T09:00:00.000Z' },
  { expression: 'now()+10d+12h', expected: '2025-01-18T21:00:00.000Z' },
  { expression: 'now()-2d+12h', expected: '2025-01-06T21:00:00.000Z' },
];

export const EDGE_CHECKS: Check[] = [
  { expression: 'now()+1mon', base: '2025-01-31T09:00:00.000Z', expected: '2025-02-28T09:00:00.000Z', note: 'month-end clamps' },
  { expression: 'now()+1y', base: '2024-02-29T00:00:00.000Z', expected: '2025-02-28T00:00:00.000Z', note: 'leap day plus a year' },
  { expression: 'now()+1mon+1m', expected: '2025-02-08T09:01:00.000Z', note: 'mon and m kept apart' },
  { expression: 'now()-9mon', expected: '2024-04-08T09:00:00.000Z', note: 'crosses a year boundary' },
];

export function runCheck(check: Check): CheckResult {
  const base = parseBaseTime(check.base ?? SPEC_BASE);
  let actual: string;
  if (!base.ok) {
    actual = `error: ${base.message}`;
  } else {
    const scanned = scan(check.expression);
    if (!scanned.ok) {
      actual = `error: ${scanned.issue.message}`;
    } else {
      const result = evaluate(base.date, scanned.segments);
      actual = result.ok ? result.date.toISOString() : `error: ${result.issue.message}`;
    }
  }
  return { ...check, actual, pass: actual === check.expected };
}
