const UNITS: Array<[string, string, string]> = [
  ['s', 'second', 'now()+30s'],
  ['m', 'minute', 'now()+15m'],
  ['h', 'hour', 'now()-3h'],
  ['d', 'day', 'now()+7d'],
  ['mon', 'month', 'now()+1mon'],
  ['y', 'year', 'now()-1y'],
];

/** Collapsible guide shown at the top of the page. Collapsed by default so the output stays in view. */
export function HowToUse() {
  return (
    <details className="card guide">
      <summary>How to use this page</summary>
      <div className="guide-body">
        <div>
          <ol>
            <li>
              Type an expression in <strong>Expression</strong>. It always starts with <code>now()</code>, then adds or
              subtracts amounts, for example <code>now()-2d+12h</code>.
            </li>
            <li>
              Choose what <code>now()</code> means in <strong>Starting time</strong>. A fixed time gives the same answer
              every run. The live clock uses the current UTC time.
            </li>
            <li>
              Read the <strong>Output</strong>. It is the final date in UTC. <strong>Step by step</strong> shows the date
              after each <code>+</code> or <code>-</code> part.
            </li>
            <li>
              Click any chip to try an example. The red chips show how mistakes are reported, with the bad characters
              underlined.
            </li>
          </ol>
          <p className="hint">
            Rules: no spaces, lowercase only, whole numbers only. Parts apply from left to right.
          </p>
        </div>
        <div className="table-scroll">
          <table className="units">
            <caption className="sr-only">Units you can use</caption>
            <thead>
              <tr>
                <th scope="col">Unit</th>
                <th scope="col">Means</th>
                <th scope="col">Example</th>
              </tr>
            </thead>
            <tbody>
              {UNITS.map(([unit, name, example]) => (
                <tr key={unit}>
                  <td>
                    <code>{unit}</code>
                  </td>
                  <td>{name}</td>
                  <td>
                    <code>{example}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="hint">
            <code>+</code> adds and <code>-</code> subtracts. <code>mon</code> is month, <code>m</code> is minute.
          </p>
        </div>
      </div>
    </details>
  );
}
