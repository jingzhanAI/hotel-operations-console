import Icon, { type IconName } from "./Icon";

/** One headline number with its label and a one-line explanation. */
export default function Figure({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  /** Undefined renders an em dash: the value is unknown, not zero. */
  value: string | number | undefined;
  detail: string;
  icon: IconName;
}) {
  return (
    <div className="figure">
      <dt className="figure__label">
        <Icon name={icon} size={16} />
        {label}
      </dt>
      <dd className="figure__value">{value ?? "—"}</dd>
      <dd className="figure__detail">{detail}</dd>
    </div>
  );
}
