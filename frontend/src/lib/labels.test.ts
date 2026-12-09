import { describe, expect, it } from "vitest";
import { humanize, initialsOf, pluralNights, toneOf } from "./labels";

describe("labels", () => {
  it("humanizes enum values in sentence case", () => {
    expect(humanize("CHECKED_IN")).toBe("Checked in");
    expect(humanize("JUNIOR_SUITE")).toBe("Junior suite");
    expect(humanize(undefined)).toBe("Unknown");
    expect(humanize("__")).toBe("Unknown");
  });
  it("maps values to tones, unknown values to neutral", () => {
    expect(toneOf("CLEAN")).toBe("positive");
    expect(toneOf("DIRTY")).toBe("attention");
    expect(toneOf("MAINTENANCE")).toBe("critical");
    expect(toneOf("IN_PROGRESS")).toBe("info");
    expect(toneOf("OCCUPIED")).toBe("neutral");
    expect(toneOf(undefined)).toBe("neutral");
  });
  it("builds initials", () => {
    expect(initialsOf("Demo Front Desk")).toBe("DF");
    expect(initialsOf("ada")).toBe("A");
    expect(initialsOf("  ")).toBe("—");
    expect(initialsOf(undefined)).toBe("—");
  });
  it("pluralizes nights", () => {
    expect(pluralNights(1)).toBe("1 night");
    expect(pluralNights(0)).toBe("0 nights");
    expect(pluralNights(undefined)).toBe("—");
  });
});
