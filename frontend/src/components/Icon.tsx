/** Outline icons drawn on a 24×24 grid for this console. */
const PATHS = {
  overview: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  rooms: "M3 18v-8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5M7 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3",
  arrivals: "M5 8h14v11H5zM9 8V5h6v3M9 12v3M15 12v3",
  housekeeping: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  departures: "M14 4H6v16h8M10 12h11M18 9l3 3-3 3",
  refresh: "M4 12a8 8 0 0 1 13.7-5.6L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.7 5.6L4 15M4 20v-5h5",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M12 14h2",
  arrow: "M5 12h14M13 6l6 6-6 6",
  ready: "M5 12.5 10 17 19 7",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
