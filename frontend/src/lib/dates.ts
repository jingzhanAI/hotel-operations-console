/**
 * Calendar-date helpers. Reservation dates are plain `YYYY-MM-DD` strings with no
 * time of day, so all arithmetic is done on calendar days in the browser's zone.
 */

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})/;

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** The calendar day of `when` in the local time zone, as `YYYY-MM-DD`. */
export function toIsoDay(when: Date = new Date()): string {
  return `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}`;
}

/** Parse the leading `YYYY-MM-DD` of a string into a local Date at noon (DST-safe). */
export function parseIsoDay(value: string | undefined): Date | undefined {
  const match = value ? ISO_DAY.exec(value) : null;
  if (!match) {
    return undefined;
  }
  const [, y, m, d] = match.map(Number);
  const date = new Date(y, m - 1, d, 12);
  // Reject roll-overs such as 2026-02-31.
  return date.getMonth() === m - 1 && date.getDate() === d ? date : undefined;
}

/** `day` moved by `offset` calendar days (negative moves backwards). */
export function shiftDay(day: string, offset: number): string {
  const date = parseIsoDay(day);
  if (!date) {
    throw new RangeError(`Not a calendar day: ${day}`);
  }
  date.setDate(date.getDate() + offset);
  return toIsoDay(date);
}

/** Whole nights between check-in and check-out, or undefined if unknown or reversed. */
export function nightsBetween(checkIn?: string, checkOut?: string): number | undefined {
  const start = parseIsoDay(checkIn);
  const end = parseIsoDay(checkOut);
  if (!start || !end) {
    return undefined;
  }
  const nights = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  return nights >= 0 ? nights : undefined;
}

/** "Mon 14 Dec" (short) or "Monday, 14 December 2026" (long); "—" when missing. */
export function formatDay(value: string | undefined, style: "short" | "long" = "short"): string {
  const date = parseIsoDay(value);
  if (!date) {
    return "—";
  }
  return new Intl.DateTimeFormat(
    undefined,
    style === "long"
      ? { weekday: "long", day: "numeric", month: "long", year: "numeric" }
      : { weekday: "short", day: "numeric", month: "short" },
  ).format(date);
}

/** Local date and time for an ISO timestamp, e.g. "14 Dec, 09:30". */
export function formatDateTime(value: string | undefined): string {
  const date = value ? new Date(value) : undefined;
  if (!date || Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
