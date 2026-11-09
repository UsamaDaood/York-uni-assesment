import { runCheck, type Check } from '../lib/checks';
import { Pill } from './Pill';

interface Props {
  title: string;
  description: string;
  checks: Check[];
}

export function ChecksCard({ title, description, checks }: Props) {
  const results = checks.map(runCheck);
  const passed = results.filter((r) => r.pass).length;
  const allPass = passed === results.length;

  return (
    <section className="card">
      <div className="row between">
        <h2>{title}</h2>
        <span className={`pill ${allPass ? 'ok' : 'err'}`}>
          <span aria-hidden="true">{allPass ? '✓' : '✕'}</span>
          {passed} of {results.length} pass
        </span>
      </div>
      <p className="summary">{description}</p>
      <ul className="checks">
        {results.map((r) => (
          <li className="check" key={`${r.expression}|${r.base ?? ''}|${r.expected}`}>
            <div className="expr">{r.expression}</div>
            <Pill ok={r.pass} yes="Pass" no="Fail" />
            <div className="line">
              {r.note ? `${r.note} · ` : ''}expected {r.expected}
            </div>
            {!r.pass && <div className="line fail">got {r.actual}</div>}
          </li>
        ))}
      </ul>
    </section>
  );
}
