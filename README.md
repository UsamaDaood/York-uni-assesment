# Relative Time Tester

A small TypeScript parser for Splunk-style relative time expressions such as `now()+1d+3h`, plus a React page for trying it out.

**Live demo:** <a href="https://baithek.com/splunk-assesment/" target="_blank" rel="noopener noreferrer">https://baithek.com/splunk-assesment/</a>

```ts
import { parse } from "./src/lib/parse";

parse("now()+10d+12h"); // Date, in UTC
```

## Run it

You need Node 18 or newer.

```bash
npm install
npm run dev        # opens the tester at http://localhost:5173
npm test           # unit tests (Vitest)
npm run typecheck  # TypeScript only
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
```

## Test it in the UI

You can check the parser without running any code. Open the live demo (<a href="https://baithek.com/splunk-assesment/" target="_blank" rel="noopener noreferrer">https://baithek.com/splunk-assesment/</a>), or run `npm run dev` and open http://localhost:5173.

### 1. Check the built-in tests

The **Spec examples** and **Edge cases** cards run automatically on every page load. Each row shows a pass or fail pill. Every row should read **Pass**. A **Fail** row means the parser or the deployed build is wrong.

### 2. Try a valid expression

1. Type `now()+1d+3h` into the **Expression** box.
2. Check the **Output** card directly under it. It shows the final UTC date, your local time and Unix milliseconds.
3. Check **Step by step**. It lists the date after each segment (`+1d`, then `+3h`).
4. Use the copy button to copy the ISO result.

### 3. Use a fixed starting time

Fixed times make results repeatable, so you can compare against expected values.

1. In **Starting time**, switch from live "now" to a fixed time.
2. Enter `2025-01-08T09:00:00.000Z`.
3. Enter `now()+10d+12h`. The expected result is `2025-01-18T21:00:00.000Z`.

### 4. Try month and year edge cases

With a fixed starting time:

| Starting time              | Expression     | Expected result                                         |
| -------------------------- | -------------- | ------------------------------------------------------- |
| `2025-01-31T00:00:00.000Z` | `now()+1mon`   | `2025-02-28T00:00:00.000Z` (day clamps to the last day) |
| `2024-02-29T00:00:00.000Z` | `now()+1y`     | `2025-02-28T00:00:00.000Z`                              |
| `2025-03-15T00:00:00.000Z` | `now()-2d+12h` | `2025-03-13T12:00:00.000Z`                              |

### 5. Try invalid input

Each of these should be rejected. The bad characters are underlined and a specific message appears.

| Type this    | Why it fails             |
| ------------ | ------------------------ |
| `NOW()+1d`   | Uppercase is not allowed |
| `now()+1D`   | Uppercase unit           |
| `now()+1.5d` | Decimals are not allowed |
| `now()+1w`   | Unknown unit             |
| `now()+d`    | Missing number           |
| `now()+1`    | Missing unit             |
| `now()+`     | Trailing operator        |
| `now() + 1d` | Spaces are not allowed   |

An invalid **Starting time** such as `2025-02-30` is also rejected.

### 6. Use the example chips

Click any example chip to load it into the Expression box. Some chips are meant to fail, so a red result on those is correct.

### What to report if something is wrong

If a result differs from the tables above, note the expression, the starting time and the Output shown, then compare with `npm test` locally.

## Supported syntax

| Part      | Values                                                           |
| --------- | ---------------------------------------------------------------- |
| Modifier  | `now()`                                                          |
| Operators | `+` add, `-` subtract                                            |
| Units     | `s` second, `m` minute, `h` hour, `d` day, `mon` month, `y` year |

An expression is `now()` followed by zero or more `[+-]<whole number><unit>` segments, for example `now()-2d+12h`.

## How it behaves

- **UTC only.** Seconds to days are added as fixed milliseconds, so daylight saving never shifts a result.
- **Months and years use the calendar.** If the target month is shorter, the day clamps to the last day: `31 Jan + 1mon` is `28 Feb`, and `29 Feb 2024 + 1y` is `28 Feb 2025`.
- **Left to right.** Segments apply in order. This only matters near month ends, where `+1mon+1d` and `+1d+1mon` can differ.
- **`mon` is never read as `m`.** Units are read as whole words.
- **Strict.** Spaces, uppercase (`NOW()`, `1D`), decimals (`1.5d`), unknown units, missing numbers or units, and trailing operators are all rejected.
- **Testable clock.** `parse(input, now)` takes the "current time" as an argument. It defaults to `new Date()`.

## API

`src/lib/parse.ts` exports:

| Function                   | Purpose                                                                                                   |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| `parse(input, now?)`       | Returns a `Date`, or throws `ParseError` (which carries an `issue` with the message and character range). |
| `scan(input)`              | Splits an expression into segments, or returns the first problem and where it is.                         |
| `evaluate(base, segments)` | Applies segments to a date and returns the date after every step.                                         |
| `parseBaseTime(text)`      | Reads a typed starting time such as `2025-01-08T09:00:00.000Z`. Always UTC.                               |

## Accessibility

Built to WCAG 2.2 AA. See [ACCESSIBILITY.md](ACCESSIBILITY.md) for what was done, how it was checked and what was not tested.

## Project layout

```
src/
  lib/
    parse.ts        parser (the part that matters)
    parse.test.ts   unit tests
    checks.ts       spec examples and edge cases shown in the UI
    format.ts       small display helpers
    contrast.ts     WCAG contrast maths
    contrast.test.ts measures every colour token pair in styles.css
  components/
    Diagnostic.tsx  marks the bad characters in an expression
    ChecksCard.tsx  pass/fail table
    Pill.tsx        status pill
    Tip.tsx         "i" help tooltip
    HowToUse.tsx    usage guide and unit table
  App.tsx           the tester page
  main.tsx          React entry
  styles.css        styling (light and dark, WCAG 2.2 AA colours)
  hooks/
    useDebounced.ts delays screen reader announcements until typing pauses
```

## The tester page

Three columns on wide screens: Expression | **Output** | Step by step, then Starting time | Spec examples | Edge cases. Two columns on tablets, one on phones.

- A collapsible "How to use this page" guide at the top, plus small "i" help tooltips beside each section (hover, focus or tap).
- An **Output** card right under the Expression box, with the final UTC date, your local time and Unix milliseconds.
- Live validation with the offending characters underlined and a specific message.
- A fixed or live starting time, which is validated too (it rejects `2025-02-30`).
- The result as ISO, local time and Unix milliseconds, with a copy button.
- A step-by-step trace showing the date after each segment.
- The spec examples and edge cases, run on every load.
- Clickable example chips, including ones that should fail.
