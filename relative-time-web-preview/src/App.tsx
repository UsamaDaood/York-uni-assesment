import { useEffect, useState } from 'react';
import { ChecksCard } from './components/ChecksCard';
import { Diagnostic } from './components/Diagnostic';
import { HowToUse } from './components/HowToUse';
import { LiveClock } from './components/LiveClock';
import { Pill } from './components/Pill';
import { Tip } from './components/Tip';
import { useDebounced } from './hooks/useDebounced';
import { EDGE_CHECKS, SPEC_BASE, SPEC_CHECKS } from './lib/checks';
import { formatLocal, localZoneName, plural } from './lib/format';
import { UNIT_NAMES, evaluate, parseBaseTime, scan, type ParseIssue } from './lib/parse';

const VALID_EXAMPLES = ['now()', 'now()+1d', 'now()+10d+12h', 'now()-2d+12h', 'now()+1mon', 'now()-1y+6h'];
const INVALID_EXAMPLES = [
  'now()+',
  'now()+1x',
  'now()+1.5d',
  'now() +1d',
  'NOW()+1d',
  '+1d',
  'now()+1d+',
  'now()++1d',
  'now()+999999999999d',
];

type Mode = 'fixed' | 'live';

export default function App() {
  const [expression, setExpression] = useState('now()+10d+12h');
  const [mode, setMode] = useState<Mode>('live');
  const [baseText, setBaseText] = useState(SPEC_BASE);
  const [tick, setTick] = useState(() => Date.now());
  const [copyMessage, setCopyMessage] = useState('');

  // In live mode, move the clock forward every second.
  useEffect(() => {
    if (mode !== 'live') return;
    setTick(Date.now());
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [mode]);

  const base =
    mode === 'live'
      ? ({ ok: true, date: new Date(tick) } as const)
      : parseBaseTime(baseText);

  const scanned = scan(expression);
  const evaluated = scanned.ok && base.ok ? evaluate(base.date, scanned.segments) : null;

  let issue: ParseIssue | null = null;
  if (!scanned.ok) issue = scanned.issue;
  else if (evaluated && !evaluated.ok) issue = evaluated.issue;

  const result = evaluated && evaluated.ok ? evaluated : null;
  const expressionValid = scanned.ok && !issue;

  // One calm announcement for screen readers, sent after typing pauses.
  // In live mode the text stays the same, so it is not repeated every second.
  let announcement = '';
  if (issue) announcement = `Invalid expression. ${issue.message}`;
  else if (!base.ok) announcement = `Invalid starting time. ${base.message}`;
  else if (result) {
    announcement =
      mode === 'live'
        ? 'Valid expression. The output updates every second.'
        : `Valid expression. Output is ${result.date.toISOString()}.`;
  }
  const spokenAnnouncement = useDebounced(announcement, 700);

  function copyResult() {
    if (!result) return;
    const text = result.date.toISOString();
    const done = (msg: string, ms?: number) => {
      setCopyMessage(msg);
      if (ms) setTimeout(() => setCopyMessage(''), ms);
    };
    try {
      navigator.clipboard.writeText(text).then(
        () => done('Copied to clipboard', 2000),
        () => done('Copy is blocked here. Select the text instead.'),
      );
    } catch {
      done('Copy is blocked here. Select the text instead.');
    }
  }

  return (
    <>
      <a className="skip" href="#main">
        Skip to main content
      </a>

      <div className="wrap">
        <header className="top">
          <div>
            <h1>Relative Time Tester</h1>
            <p>
              Type an expression such as <code>now()+1d+3h</code> and see the UTC result, with each step shown and
              every mistake pointed out.
            </p>
          </div>
          <LiveClock />
        </header>

        <main id="main" tabIndex={-1}>
          <HowToUse />

          {/* DOM order is reading order. Three columns on wide screens: Expression | Output | Steps, then
              Starting time | Spec examples | Edge cases. */}
          <div className="grid">
            <section className="card">
              <div className="field">
                <div className="row between">
                  <span className="label-row">
                    <label className="label" htmlFor="expr">
                      Expression
                    </label>
                    <Tip label="Expression">
                      Start with <code>now()</code>, then add or subtract amounts. <code>now()-2d+12h</code> means two
                      days ago, plus twelve hours. No spaces, and units are lowercase.
                    </Tip>
                  </span>
                  {expression.length > 0 && <Pill ok={expressionValid} yes="Valid" no="Invalid" />}
                </div>
                <input
                  id="expr"
                  type="text"
                  className={issue ? 'bad' : ''}
                  value={expression}
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="none"
                  aria-invalid={!!issue}
                  aria-describedby={issue ? 'expr-hint expr-diag' : 'expr-hint'}
                  onChange={(e) => setExpression(e.target.value)}
                />
                <p className="hint" id="expr-hint">
                  Format: <code>now()</code>, then <code>+</code> or <code>-</code>, a whole number and a unit (s, m, h,
                  d, mon, y).
                </p>
              </div>

              {issue && <Diagnostic id="expr-diag" text={expression} issue={issue} />}

              <div className="field">
                <span className="label-row">
                  <span className="label" id="valid-label">
                    Try a valid one
                  </span>
                  <Tip label="Valid examples">Choose an example to put it in the Expression box.</Tip>
                </span>
                <div className="row" role="group" aria-labelledby="valid-label">
                  {VALID_EXAMPLES.map((x) => (
                    <button key={x} type="button" className="chip" onClick={() => setExpression(x)}>
                      {x}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="label-row">
                  <span className="label" id="invalid-label">
                    Try one that should fail
                  </span>
                  <Tip label="Invalid examples">
                    These are deliberately wrong. Choose one to see how the error message and underline work.
                  </Tip>
                </span>
                <div className="row" role="group" aria-labelledby="invalid-label">
                  {INVALID_EXAMPLES.map((x) => (
                    <button key={x} type="button" className="chip invalid" onClick={() => setExpression(x)}>
                      {x}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="card output">
              <div className="title-row">
                <h2>Output</h2>
                <Tip label="Output">
                  The final date and time in UTC. You also get it in your own time zone and as Unix milliseconds. Use
                  Copy ISO to copy the UTC value.
                </Tip>
              </div>
              {result ? (
                <div className="result">
                  <div className="field">
                    <span className="label">UTC</span>
                    <p className="big">{result.date.toISOString()}</p>
                  </div>
                  <div className="row">
                    <button type="button" className="btn" onClick={copyResult}>
                      Copy ISO
                    </button>
                    <span className="hint" role="status">
                      {copyMessage}
                    </span>
                  </div>
                  <dl className="kv">
                    <dt>Your time ({localZoneName()})</dt>
                    <dd>{formatLocal(result.date)}</dd>
                    <dt>Unix ms</dt>
                    <dd>{result.date.getTime()}</dd>
                    <dt>Started at</dt>
                    <dd>{base.ok ? base.date.toISOString() : ''}</dd>
                  </dl>
                </div>
              ) : (
                <p className="empty">
                  {issue
                    ? 'Fix the problem in the Expression box to see the output.'
                    : !base.ok
                      ? 'Fix the starting time to see the output.'
                      : 'Enter an expression to see the output.'}
                </p>
              )}
            </section>

            <section className="card">
              <div className="title-row">
                <h2>Step by step</h2>
                <Tip label="Step by step">
                  Each <code>+</code> or <code>-</code> part is applied from left to right. The line under it is the
                  date after that part.
                </Tip>
              </div>
              {result && base.ok && result.steps.length > 0 ? (
                <ol className="steps">
                  <li>
                    <span className="what">Start from now()</span>
                    <span className="tok">now()</span>
                    <span className="at">{base.date.toISOString()}</span>
                  </li>
                  {result.steps.map(({ segment, date }) => (
                    <li key={segment.start}>
                      <span className="what">
                        {segment.op === '+' ? 'Add ' : 'Subtract '}
                        {plural(segment.amount, UNIT_NAMES[segment.unit])}
                      </span>
                      <span className="tok">
                        {segment.op}
                        {segment.amount}
                        {segment.unit}
                      </span>
                      <span className="at">{date.toISOString()}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="empty">
                  {result
                    ? 'No offsets, so the output is the starting time.'
                    : 'Steps appear here once the expression is valid.'}
                </p>
              )}
            </section>

            <section className="card">
              <div className="title-row">
                <h2>Starting time</h2>
                <Tip label="Starting time">
                  This is what <code>now()</code> equals. Fixed time gives the same result every run, which is best for
                  testing. Live clock uses the current UTC time and updates each second.
                </Tip>
              </div>
              <fieldset className="radios">
                <legend className="label">Clock</legend>
                <label htmlFor="mode-fixed">
                  <input
                    id="mode-fixed"
                    type="radio"
                    name="mode"
                    checked={mode === 'fixed'}
                    onChange={() => setMode('fixed')}
                  />
                  Fixed time
                </label>
                <label htmlFor="mode-live">
                  <input
                    id="mode-live"
                    type="radio"
                    name="mode"
                    checked={mode === 'live'}
                    onChange={() => setMode('live')}
                  />
                  Live clock
                </label>
              </fieldset>
              <div className="field">
                <label className="label" htmlFor="base">
                  What now() means (UTC)
                </label>
                <input
                  id="base"
                  type="text"
                  className={mode === 'fixed' && !base.ok ? 'bad' : ''}
                  value={mode === 'live' ? new Date(tick).toISOString() : baseText}
                  disabled={mode === 'live'}
                  spellCheck={false}
                  autoComplete="off"
                  aria-invalid={mode === 'fixed' && !base.ok}
                  aria-describedby={mode === 'fixed' && !base.ok ? 'base-hint base-error' : 'base-hint'}
                  onChange={(e) => setBaseText(e.target.value)}
                />
                <p className="hint" id="base-hint">
                  {mode === 'live'
                    ? 'Showing the real current UTC time. It updates every second.'
                    : 'You can type any UTC date. The spec examples use 2025-01-08T09:00:00.000Z.'}
                </p>
                {mode === 'fixed' && !base.ok && (
                  <p className="field-error" id="base-error">
                    <strong>Problem:</strong> {base.message}
                  </p>
                )}
                <div className="row">
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => {
                      setBaseText(SPEC_BASE);
                      setMode('fixed');
                    }}
                  >
                    Use spec time (8 Jan 2025)
                  </button>
                </div>
              </div>
            </section>

            <ChecksCard
              title="Spec examples"
              description="Each row runs the parser against the starting time 2025-01-08T09:00:00.000Z."
              checks={SPEC_CHECKS}
            />
            <ChecksCard
              title="Edge cases"
              description="Month ends, leap days and unit mix-ups, each with its own starting time."
              checks={EDGE_CHECKS}
            />
          </div>
        </main>
      </div>

      {/* Polite announcement for screen readers. Visually hidden. */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {spokenAnnouncement}
      </div>
    </>
  );
}
