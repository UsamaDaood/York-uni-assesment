import { useEffect, useId, useState, type ReactNode } from 'react';

interface Props {
  /** Short name of what the tip explains. Used for screen readers. */
  label: string;
  children: ReactNode;
}

/**
 * Help button with a pop-up. Written to meet WCAG 1.4.13 (content on hover or focus):
 *  - dismissible: Escape closes it without moving focus
 *  - hoverable: the pop-up is part of the hover area, so the pointer can move onto it
 *  - persistent: it stays until hover or focus leaves, or the user dismisses it
 * Touch: tapping toggles it (the pointer-enter handler ignores touch).
 * The text is linked with aria-describedby, so screen readers read it with the button.
 */
export function Tip({ label, children }: Props) {
  const id = useId();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [pinned, setPinned] = useState(false);
  const visible = hover || focus || pinned;

  const close = () => {
    setHover(false);
    setFocus(false);
    setPinned(false);
  };

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible]);

  return (
    <span
      className="tip"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <button
        type="button"
        className="tip-btn"
        aria-label={`Help: ${label}`}
        aria-describedby={id}
        onFocus={() => setFocus(true)}
        onBlur={() => {
          setFocus(false);
          setPinned(false);
        }}
        onClick={() => (visible ? close() : setPinned(true))}
      >
        <span aria-hidden="true">i</span>
      </button>
      <span className="tip-pop" role="tooltip" id={id} hidden={!visible}>
        <span className="tip-box">{children}</span>
      </span>
    </span>
  );
}
