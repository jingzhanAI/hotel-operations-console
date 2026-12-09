/** Room-status arithmetic for the occupancy figures and chart. */
import type { RoomStatusCount } from "../api/types";

export interface StatusTally {
  status: string;
  count: number;
}

export interface Occupancy {
  tallies: StatusTally[];
  total: number;
  occupied: number;
  clean: number;
  dirty: number;
  maintenance: number;
  /** Occupied rooms as a whole percentage of ALL rooms (maintenance included). */
  percent: number;
}

/** Order in which statuses are listed and drawn; others follow alphabetically. */
const ORDER = ["OCCUPIED", "CLEAN", "DIRTY", "MAINTENANCE"];

export function summarizeRooms(rows: RoomStatusCount[] | undefined): Occupancy {
  const byStatus = new Map<string, number>();
  for (const row of rows ?? []) {
    const status = row.status ?? "UNKNOWN";
    byStatus.set(status, (byStatus.get(status) ?? 0) + row.count);
  }
  const rank = (s: string) => (ORDER.includes(s) ? ORDER.indexOf(s) : ORDER.length);
  const tallies = [...byStatus.entries()]
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => rank(a.status) - rank(b.status) || a.status.localeCompare(b.status));
  const get = (s: string) => byStatus.get(s) ?? 0;
  const total = tallies.reduce((sum, t) => sum + t.count, 0);
  return {
    tallies,
    total,
    occupied: get("OCCUPIED"),
    clean: get("CLEAN"),
    dirty: get("DIRTY"),
    maintenance: get("MAINTENANCE"),
    percent: total > 0 ? Math.round((get("OCCUPIED") / total) * 100) : 0,
  };
}

const SEGMENT_COLORS: Record<string, string> = {
  OCCUPIED: "var(--color-primary)",
  CLEAN: "var(--color-botanical)",
  DIRTY: "var(--color-ochre)",
  MAINTENANCE: "var(--color-terracotta)",
};

/** CSS conic-gradient with one segment per status, proportional to its count. */
export function ringBackground(occupancy: Occupancy): string {
  if (occupancy.total === 0) {
    return "var(--color-border)";
  }
  let start = 0;
  const stops = occupancy.tallies.map(({ status, count }) => {
    const end = start + (count / occupancy.total) * 360;
    const color = SEGMENT_COLORS[status] ?? "var(--color-border)";
    const stop = `${color} ${start.toFixed(2)}deg ${end.toFixed(2)}deg`;
    start = end;
    return stop;
  });
  return `conic-gradient(${stops.join(", ")})`;
}
