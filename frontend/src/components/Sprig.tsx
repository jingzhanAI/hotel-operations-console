/** Decorative single-line sprig: a curved stem with alternating leaves. */
const LEAVES: Array<[number, number, number]> = [
  // [x, y, rotation in degrees]
  [74, 132, -35],
  [98, 112, 40],
  [80, 94, -40],
  [104, 74, 35],
  [90, 56, -45],
  [110, 38, 30],
];

export default function Sprig({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`sprig ${className}`.trim()}
      viewBox="0 0 160 180"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M70 176 C72 140 82 96 112 20" />
      {LEAVES.map(([x, y, angle]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="16" ry="6.5" transform={`rotate(${angle} ${x} ${y})`} />
      ))}
    </svg>
  );
}
