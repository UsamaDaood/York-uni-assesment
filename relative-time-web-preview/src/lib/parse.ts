/**
 * Relative time modifier parser (Splunk-style), e.g. "now()+1d+3h".
 * All calculations are done in UTC.
 *
 * The public entry point is `parse()`. `scan()` and `evaluate()` are exported
 * as well because the UI uses them to report exactly where an expression is
 * wrong and to show the date after every step.
 */

export type Unit = 's' | 'm' | 'h' | 'd' | 'mon' | 'y';
export type Operator = '+' | '-';

export const UNIT_NAMES: Record<Unit, string> = {
  s: 'second',
  m: 'minute',
  h: 'hour',
  d: 'day',
  mon: 'month',
  y: 'year',
};

const MS_PER_UNIT = {
  s: 1000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
} as const;

export interface Segment {
  op: Operator;
  amount: number;
  unit: Unit;
  /** Index of the operator in the input. */
  start: number;
  /** Index just after the unit in the input. */
  end: number;
}

export interface ParseIssue {
  message: string;
  /** Character range in the input to highlight. start >= input.length means "at the end". */
  start: number;
  end: number;
}

export type ScanResult =
  | { ok: true; segments: Segment[] }
  | { ok: false; issue: ParseIssue };

export interface Step {
  segment: Segment;
  date: Date;
}

export type EvaluateResult =
  | { ok: true; date: Date; steps: Step[] }
  | { ok: false; issue: ParseIssue; steps: Step[] };

export class ParseError extends Error {
  readonly issue: ParseIssue;
  constructor(issue: ParseIssue) {
    super(issue.message);
    this.name = 'ParseError';
    this.issue = issue;
  }
}

const PREFIX = 'now()';

function isUnit(value: string): value is Unit {
  return Object.prototype.hasOwnProperty.call(UNIT_NAMES, value);
}

const isDigit = (c: string): boolean => c >= '0' && c <= '9';
const isLetter = (c: string): boolean => /[A-Za-z]/.test(c);

function failScan(message: string, start: number, end: number): ScanResult {
  return { ok: false, issue: { message, start, end } };
}

/**
 * Break an expression into segments, or report the first problem found.
 * The grammar is strict: `now()` followed by zero or more `[+-]<integer><unit>`.
 * "mon" is read as a whole word, so months are never mistaken for minutes.
 */
export function scan(input: string): ScanResult {
  if (input.length === 0) {
    return failScan('Enter an expression, for example now()+1d.', 0, 0);
  }

  if (!input.startsWith(PREFIX)) {
    const head = input.slice(0, PREFIX.length);
    if (head.toLowerCase() === PREFIX) return failScan('Write now() in lowercase.', 0, PREFIX.length);
    if (input.slice(0, 3).toLowerCase() === 'now') {
      return failScan('Write now() with parentheses.', 0, Math.min(input.length, PREFIX.length));
    }
    return failScan('An expression must start with now().', 0, Math.min(input.length, PREFIX.length));
  }

  const segments: Segment[] = [];
  let i = PREFIX.length;

  while (i < input.length) {
    const c = input[i];
    if (c === ' ' || c === '\t') return failScan('Spaces are not allowed. Remove the space.', i, i + 1);
    if (c !== '+' && c !== '-') return failScan(`Expected + or - here, found "${c}".`, i, i + 1);

    const opIndex = i;
    i++;

    let j = i;
    while (j < input.length && isDigit(input[j])) j++;
    if (j === i) {
      if (i >= input.length) return failScan('Add a number after the operator, for example +1d.', i, i + 1);
      const next = input[i];
      if (next === '+' || next === '-') {
        return failScan('Two operators in a row. Put a number and unit between them.', i, i + 1);
      }
      if (next === ' ') return failScan('Spaces are not allowed. Remove the space.', i, i + 1);
      return failScan(`Expected a whole number after "${input[opIndex]}", found "${next}".`, i, i + 1);
    }

    const digits = input.slice(i, j);
    i = j;
    if (input[i] === '.') return failScan('Only whole numbers are supported.', i, i + 1);

    let k = i;
    while (k < input.length && isLetter(input[k])) k++;
    const unit = input.slice(i, k);
    if (unit === '') {
      if (input[i] === ' ') return failScan('Spaces are not allowed. Remove the space.', i, i + 1);
      return failScan('Add a unit after the number: s, m, h, d, mon or y.', i, i + 1);
    }
    if (!isUnit(unit)) {
      if (isUnit(unit.toLowerCase())) {
        return failScan(`Units are lowercase. Use "${unit.toLowerCase()}".`, i, k);
      }
      return failScan(`Unknown unit "${unit}". Use s, m, h, d, mon or y.`, i, k);
    }

    const amount = Number(digits);
    if (!Number.isSafeInteger(amount)) return failScan('That number is too large.', i - digits.length, i);

    segments.push({ op: input[opIndex] as Operator, amount, unit, start: opIndex, end: k });
    i = k;
  }

  return { ok: true, segments };
}

/**
 * Add calendar months in UTC. If the target month is shorter than the source
 * day (Jan 31 + 1 month), the result clamps to the last day of the target
 * month instead of overflowing into the next one.
 */
function addMonthsUTC(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const daysInTargetMonth = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(day, daysInTargetMonth));
  return result;
}

function applyOffset(date: Date, amount: number, unit: Unit): Date {
  switch (unit) {
    case 'mon':
      return addMonthsUTC(date, amount);
    case 'y':
      return addMonthsUTC(date, amount * 12);
    default:
      return new Date(date.getTime() + amount * MS_PER_UNIT[unit]);
  }
}

/** Apply segments left to right, recording the date after each step. */
export function evaluate(base: Date, segments: Segment[]): EvaluateResult {
  let current = new Date(base.getTime());
  const steps: Step[] = [];

  for (const segment of segments) {
    const signed = segment.op === '-' ? -segment.amount : segment.amount;
    const next = applyOffset(current, signed, segment.unit);
    if (Number.isNaN(next.getTime())) {
      return {
        ok: false,
        steps,
        issue: {
          message: `Step ${segment.op}${segment.amount}${segment.unit} moves the date outside the supported range.`,
          start: segment.start,
          end: segment.end,
        },
      };
    }
    steps.push({ segment, date: next });
    current = next;
  }

  return { ok: true, date: current, steps };
}

/**
 * Parse a relative time string and return the resulting Date.
 * @param input e.g. "now()", "now()+10d+12h", "now()-2d+12h"
 * @param now   injectable "current time" (defaults to the real now) for testing
 * @throws ParseError when the expression is invalid
 */
export function parse(input: string, now: Date = new Date()): Date {
  const scanned = scan(input);
  if (!scanned.ok) throw new ParseError(scanned.issue);
  const result = evaluate(now, scanned.segments);
  if (!result.ok) throw new ParseError(result.issue);
  return result.date;
}

export type BaseTimeResult = { ok: true; date: Date } | { ok: false; message: string };

/**
 * Read a user-typed starting time. Accepts 2025-01-08, 2025-01-08T09:00 and
 * 2025-01-08T09:00:00.000Z. Everything is read as UTC.
 */
export function parseBaseTime(text: string): BaseTimeResult {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?Z?$/i.exec(text.trim());
  if (!m) return { ok: false, message: 'Use UTC format like 2025-01-08T09:00:00.000Z.' };

  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4] ?? 0);
  const minute = Number(m[5] ?? 0);
  const second = Number(m[6] ?? 0);
  const ms = Number((m[7] ?? '0').padEnd(3, '0'));

  if (month < 1 || month > 12 || hour > 23 || minute > 59 || second > 59) {
    return { ok: false, message: 'Month, hour, minute or second is out of range.' };
  }
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second, ms));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return { ok: false, message: 'That date does not exist, for example 30 February.' };
  }
  return { ok: true, date };
}
