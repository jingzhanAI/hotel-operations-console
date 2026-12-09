import { humanize, type Tone, toneOf } from "../lib/labels";

/** Small tinted pill for a status or priority value. */
export default function StatusPill({
  value,
  label,
  tone,
}: {
  value?: string;
  /** Text to show instead of the humanized value. */
  label?: string;
  tone?: Tone;
}) {
  return (
    <span className={`pill tone-${tone ?? toneOf(value)}`}>
      <span className="pill__dot" aria-hidden="true" />
      {label ?? humanize(value)}
    </span>
  );
}
