import { describe, expect, it } from "vitest";
import { formatDateTime, formatDay, nightsBetween, parseIsoDay, shiftDay, toIsoDay } from "./dates";

describe("calendar days", () => {
  it("uses the local calendar day", () => {
    expect(toIsoDay(new Date(2026, 11, 8, 0, 30))).toBe("2026-12-08");
    expect(toIsoDay(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
  it("parses valid days and rejects invalid ones", () => {
    expect(parseIsoDay("2026-12-08")?.getDate()).toBe(8);
    expect(parseIsoDay("2026-12-08T10:00:00Z")?.getMonth()).toBe(11);
    expect(parseIsoDay("2026-02-31")).toBeUndefined();
    expect(parseIsoDay("not a date")).toBeUndefined();
    expect(parseIsoDay(undefined)).toBeUndefined();
  });
  it("shifts across month, year, and leap-day boundaries", () => {
    expect(shiftDay("2026-12-30", 7)).toBe("2027-01-06");
    expect(shiftDay("2028-02-28", 1)).toBe("2028-02-29");
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
    expect(() => shiftDay("bad", 1)).toThrow(RangeError);
  });
  it("counts nights and refuses reversed or missing stays", () => {
    expect(nightsBetween("2026-12-08", "2026-12-09")).toBe(1);
    expect(nightsBetween("2026-03-28", "2026-04-02")).toBe(5); // across a DST change
    expect(nightsBetween("2026-12-09", "2026-12-08")).toBeUndefined();
    expect(nightsBetween(undefined, "2026-12-08")).toBeUndefined();
  });
  it("formats missing values as an em dash", () => {
    expect(formatDay(undefined)).toBe("—");
    expect(formatDay("2026-13-01")).toBe("—");
    expect(formatDateTime("nonsense")).toBe("—");
    expect(formatDay("2026-12-08")).toMatch(/8/);
  });
});
