/** Presentation helpers for enum-like values coming from the API. */

export type Tone = "positive" | "attention" | "critical" | "info" | "neutral";

const TONES: Record<string, Tone> = {
  CLEAN: "positive",
  COMPLETED: "positive",
  DIRTY: "attention",
  PENDING: "attention",
  HIGH: "attention",
  MAINTENANCE: "critical",
  URGENT: "critical",
  CANCELLED: "critical",
  IN_PROGRESS: "info",
  CONFIRMED: "info",
  CHECKED_IN: "info",
};

/** Visual tone for a status/priority value; unknown values are neutral. */
export function toneOf(value: string | undefined): Tone {
  return (value && TONES[value]) || "neutral";
}

/** "CHECKED_IN" → "Checked in"; missing values → "Unknown". */
export function humanize(value: string | undefined): string {
  if (!value) {
    return "Unknown";
  }
  const words = value.toLowerCase().split(/[_\s]+/).filter(Boolean);
  if (words.length === 0) {
    return "Unknown";
  }
  const sentence = words.join(" ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

/** Up to two initials, e.g. "Ada Lovelace" → "AL"; "—" when nothing usable. */
export function initialsOf(name: string | undefined): string {
  const letters = (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase());
  return letters.length > 0 ? letters.join("") : "—";
}

/** "1 night" / "3 nights" / "—". */
export function pluralNights(nights: number | undefined): string {
  if (nights === undefined) {
    return "—";
  }
  return `${nights} ${nights === 1 ? "night" : "nights"}`;
}
