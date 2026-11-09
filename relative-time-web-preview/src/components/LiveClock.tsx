import { useEffect, useState } from 'react';
import { formatLocal, formatUtc, localZoneName } from '../lib/format';

/**
 * Always-on clock: current UTC time and the viewer's local time.
 * It is not a live region, so screen readers are not interrupted every second.
 */
export function LiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="clock" role="group" aria-label="Current time">
      <div className="clock-row">
        <span className="label">UTC now</span>
        <time className="clock-val" dateTime={now.toISOString()}>
          {formatUtc(now)}
        </time>
      </div>
      <div className="clock-row">
        <span className="label">Your time now</span>
        <time className="clock-val" dateTime={now.toISOString()}>
          {formatLocal(now)}
        </time>
      </div>
      <p className="hint">Your time zone: {localZoneName()}</p>
    </div>
  );
}
