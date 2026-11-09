import type { ParseIssue } from '../lib/parse';

interface Props {
  id: string;
  text: string;
  issue: ParseIssue;
}

/**
 * Shows the expression with the offending characters marked, plus the message.
 * Not a live region on purpose: announcing every keystroke is noisy. The page
 * announces the problem once, after typing pauses (see App.tsx).
 * The input points at this element with aria-describedby.
 */
export function Diagnostic({ id, text, issue }: Props) {
  const atEnd = issue.start >= text.length;
  return (
    <div className="diag" id={id}>
      {text.length > 0 && (
        <div className="mirror" aria-hidden="true">
          {text.slice(0, issue.start)}
          <mark>{atEnd ? ' ' : text.slice(issue.start, issue.end)}</mark>
          {text.slice(issue.end)}
        </div>
      )}
      <p className="msg">
        <strong>Problem:</strong> {issue.message}
      </p>
    </div>
  );
}
