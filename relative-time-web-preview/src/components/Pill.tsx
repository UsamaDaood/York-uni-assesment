interface Props {
  ok: boolean;
  yes: string;
  no: string;
}

/** Status pill. The symbol is decorative; the words carry the meaning, so it never relies on colour alone. */
export function Pill({ ok, yes, no }: Props) {
  return (
    <span className={`pill ${ok ? 'ok' : 'err'}`}>
      <span aria-hidden="true">{ok ? '✓' : '✕'}</span>
      {ok ? yes : no}
    </span>
  );
}
