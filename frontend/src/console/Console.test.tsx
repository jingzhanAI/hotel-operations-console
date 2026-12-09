import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Console from "./Console";

// Synthetic hook results are test fixtures only; the app has no sample-data path.
const state = vi.hoisted(() => ({ mode: "empty" as "empty" | "loading" | "denied" | "populated" }));

vi.mock("../api/hooks", () => {
  const common = () => ({
    isLoading: state.mode === "loading",
    error: state.mode === "denied" ? new Error("403 Forbidden") : undefined,
    refetch: vi.fn(),
  });
  const list = () => ({ ...common(), data: [], hasMore: false, fetchMore: vi.fn() });
  const count = () => ({ ...common(), data: { count: state.mode === "populated" ? 5 : 0 } });
  return {
    useRoomStatusSummary: () => ({
      ...common(),
      data:
        state.mode === "populated"
          ? [
              { status: "OCCUPIED", count: 1 },
              { status: "CLEAN", count: 3 },
            ]
          : [],
    }),
    useArrivalCount: count,
    useDepartureCount: count,
    useRooms: list,
    useArrivals: list,
    useGuests: list,
    useHousekeepingTasks: list,
  };
});

const render = (props: Parameters<typeof Console>[0] = {}) => renderToStaticMarkup(<Console {...props} />);

describe("Console", () => {
  beforeEach(() => {
    state.mode = "empty";
  });
  it("renders the shell, navigation, and empty states without sample data", () => {
    const html = render();
    expect(html).toContain("Today across the property.");
    expect(html).toContain("No records for this view yet");
    expect(html).toContain('aria-label="Sections (compact)"');
    expect(html).toContain("Read-only");
    expect(html).toContain("Skip to content");
  });
  it("explains missing access instead of showing data", () => {
    state.mode = "denied";
    const html = render();
    expect(html).toContain("have access to this information");
    expect(html).not.toContain("No records for this view yet");
  });
  it("shows a loading note inside the layout", () => {
    state.mode = "loading";
    const html = render();
    expect(html).toContain("Updating…");
    expect(html).toContain("Today across the property.");
    expect(html).not.toContain("No records for this view yet");
  });
  it("computes occupancy from server counts and shows key figures", () => {
    state.mode = "populated";
    const html = render();
    expect(html).toContain("25%");
    expect(html).toContain("1 of 4 rooms occupied");
    expect(html).toContain('aria-label="1 of 4 rooms occupied"');
    expect(html).toMatch(/figure__value">5</);
  });
  it("shows unknown figures as a dash, never zero", () => {
    state.mode = "denied";
    expect(render()).toMatch(/figure__value">—</);
  });
  it("shows the signed-in user and a sign-out control", () => {
    const html = render({
      user: { userId: 1, username: "fd", fullName: "Demo Front Desk", role: "front_desk" },
      onSignOut: () => undefined,
    });
    expect(html).toContain("Demo Front Desk");
    expect(html).toContain("Front desk");
    expect(html).toContain(">DF<");
    expect(html).toContain("Sign out");
  });
});
