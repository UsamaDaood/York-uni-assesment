
// Relative time modifier parser (Splunk-style), e.g. "now()+1d+3h".
// All calculations are done in UTC.


export type Unit = 's' | 'm' | 'h' | 'd' | 'mon' | 'y';

const MS_PER_UNIT: Record<'s' | 'm' | 'h' | 'd', number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

// Whole string must be: now() followed by zero or more [+-]<int><unit> segments.
// "mon" is listed before "m" so months are never mistaken for minutes.
const SEGMENT = '[+-]\\d+(?:mon|s|m|h|d|y)';
const FULL_PATTERN = new RegExp(`^now\\(\\)((?:${SEGMENT})*)$`);
const SEGMENT_PATTERN = /([+-])(\d+)(mon|s|m|h|d|y)/g;


// * Add `amount` calendar months to a UTC date. If the target month is shorter
// * than the source day (e.g. Jan 31 + 1mon), the result clamps to the last day
// * of the target month rather than overflowing into the following month.

function addMonthsUTC(date: Date, amount: number): Date {
  const result = new Date(date.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1); // avoid overflow while changing the month
  result.setUTCMonth(result.getUTCMonth() + amount);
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
      return addMonthsUTC(date, amount * 12); // keeps Feb 29 -> Feb 28 on non-leap years
    default:
      return new Date(date.getTime() + amount * MS_PER_UNIT[unit]);
  }
}

/**
 * Parse a relative time string and return the resulting Date.
 * @param input e.g. "now()", "now()+10d+12h", "now()-2d+12h"
 * @param now   injectable "current time" (defaults to the real now) for testability
 * @throws Error if the string is not valid
 */
export function parse(input: string, now: Date = new Date()): Date {
  if (typeof input !== 'string') {
    throw new Error('Input must be a string');
  }

  const match = FULL_PATTERN.exec(input.trim());
  if (!match) {
    throw new Error(`Invalid time expression: "${input}"`);
  }

  let date = new Date(now.getTime());
  for (const seg of match[1].matchAll(SEGMENT_PATTERN)) {
    const [, op, digits, unit] = seg;
    const amount = (op === '-' ? -1 : 1) * Number(digits);
    date = applyOffset(date, amount, unit as Unit);
  }

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Expression results in an out-of-range date: "${input}"`);
  }
  return date;
}
