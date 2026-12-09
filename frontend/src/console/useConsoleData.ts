/**
 * All server data the console needs, plus values derived from it.
 * Business rules (arrival window, departures) are applied by the API; this hook only
 * joins results (guests and rooms for the arrivals list) and summarizes room status.
 */
import { useMemo } from "react";
import { ApiError } from "../api/client";
import {
  useArrivalCount,
  useArrivals,
  useDepartureCount,
  useGuests,
  useHousekeepingTasks,
  useRoomStatusSummary,
  useRooms,
} from "../api/hooks";
import type { Guest, Room } from "../api/types";
import { summarizeRooms } from "../lib/occupancy";

export type ViewId = "overview" | "rooms" | "arrivals" | "housekeeping";

function distinct(values: Array<string | undefined>): string[] {
  return [...new Set(values.filter((v): v is string => Boolean(v)))];
}

export function useConsoleData(view: ViewId, day: string, windowDays: number) {
  const summary = useRoomStatusSummary();
  const arrivalCount = useArrivalCount(day, windowDays);
  const departureCount = useDepartureCount(day);
  const rooms = useRooms();
  const arrivals = useArrivals(day, windowDays);
  const tasks = useHousekeepingTasks({ enabled: view === "housekeeping" });

  // Second-level lookups for the arrivals list.
  const guestIds = distinct((arrivals.data ?? []).map((r) => r.guestId));
  const roomIds = distinct((arrivals.data ?? []).map((r) => r.roomId));
  const guests = useGuests(guestIds, { enabled: guestIds.length > 0, autoFetchMore: true });
  const arrivalRooms = useRooms({ ids: roomIds, enabled: roomIds.length > 0, autoFetchMore: true });

  const occupancy = useMemo(() => summarizeRooms(summary.data), [summary.data]);
  const guestById = useMemo(
    () => new Map<string, Guest>((guests.data ?? []).map((g) => [g.guestId, g])),
    [guests.data],
  );
  const roomById = useMemo(
    () =>
      new Map<string, Room>(
        [...(rooms.data ?? []), ...(arrivalRooms.data ?? [])].map((r) => [r.roomId, r]),
      ),
    [rooms.data, arrivalRooms.data],
  );
  const guestsForbidden = guests.error instanceof ApiError && guests.error.status === 403;

  /** Refetch everything visible; resolves to false if any request failed. */
  async function refreshAll(): Promise<boolean> {
    const results = await Promise.all([
      summary.refetch(),
      arrivalCount.refetch(),
      departureCount.refetch(),
      rooms.refetch(),
      arrivals.refetch(),
      ...(guestIds.length ? [guests.refetch()] : []),
      ...(roomIds.length ? [arrivalRooms.refetch()] : []),
      ...(view === "housekeeping" ? [tasks.refetch()] : []),
    ]);
    return results.every((r) => !(r as { isError?: boolean } | undefined)?.isError);
  }

  return {
    summary,
    occupancy,
    arrivalCount,
    departureCount,
    rooms,
    arrivals,
    guests,
    guestById,
    guestsForbidden,
    arrivalRooms,
    roomById,
    tasks,
    refreshAll,
  };
}

export type ConsoleData = ReturnType<typeof useConsoleData>;
