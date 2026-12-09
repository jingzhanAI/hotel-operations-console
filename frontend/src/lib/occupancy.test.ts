import { describe, expect, it } from "vitest";
import { ringBackground, summarizeRooms } from "./occupancy";

describe("summarizeRooms", () => {
  it("computes occupancy against all rooms, maintenance included", () => {
    const s = summarizeRooms([
      { status: "CLEAN", count: 3 },
      { status: "OCCUPIED", count: 1 },
    ]);
    expect(s.total).toBe(4);
    expect(s.occupied).toBe(1);
    expect(s.percent).toBe(25);
    expect(s.tallies.map((t) => t.status)).toEqual(["OCCUPIED", "CLEAN"]); // fixed display order
  });
  it("counts missing statuses as UNKNOWN and merges duplicates", () => {
    const s = summarizeRooms([
      { status: undefined, count: 2 },
      { count: 1 },
      { status: "MAINTENANCE", count: 1 },
    ]);
    expect(s.tallies).toEqual([
      { status: "MAINTENANCE", count: 1 },
      { status: "UNKNOWN", count: 3 },
    ]);
    expect(s.percent).toBe(0);
  });
  it("handles no data", () => {
    expect(summarizeRooms(undefined)).toMatchObject({ total: 0, percent: 0, tallies: [] });
    expect(ringBackground(summarizeRooms([]))).toBe("var(--color-border)");
  });
  it("draws proportional ring segments", () => {
    const ring = ringBackground(summarizeRooms([
      { status: "OCCUPIED", count: 1 },
      { status: "CLEAN", count: 3 },
    ]));
    expect(ring).toContain("var(--color-primary) 0.00deg 90.00deg");
    expect(ring).toContain("var(--color-botanical) 90.00deg 360.00deg");
  });
});
