/**
 * Data hooks for the hotel API, built on TanStack Query.
 *
 * They return the same shape the OSDK hooks did
 * ({ data, isLoading, error, hasMore, fetchMore, refetch }), so Home.tsx only
 * needed its imports and call sites changed, not its rendering logic.
 */
import { useEffect } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { apiGet, type QueryParams } from "./client";
import type {
  Count,
  Guest,
  HousekeepingTask,
  Page,
  Reservation,
  Room,
  RoomStatusCount,
} from "./types";

export interface ValueResult<T> {
  data: T | undefined;
  /** True while any request for this data is in flight. */
  isLoading: boolean;
  error: Error | undefined;
  refetch: () => Promise<unknown>;
}

export interface ListResult<T> extends ValueResult<T[]> {
  hasMore: boolean;
  fetchMore: () => Promise<void>;
}

interface ListOptions {
  enabled?: boolean;
  /** Keep loading pages until all records are fetched. */
  autoFetchMore?: boolean;
}

function useValue<T>(path: string, params?: QueryParams): ValueResult<T> {
  const query = useQuery({
    queryKey: [path, params],
    queryFn: ({ signal }) => apiGet<T>(path, params, signal),
  });
  return {
    data: query.data,
    isLoading: query.isFetching,
    error: query.error ?? undefined,
    refetch: query.refetch,
  };
}

function useList<T>(path: string, params: QueryParams, options: ListOptions = {}): ListResult<T> {
  const { enabled = true, autoFetchMore = false } = options;
  const query = useInfiniteQuery({
    queryKey: [path, params],
    queryFn: ({ pageParam, signal }) =>
      apiGet<Page<T>>(path, { ...params, cursor: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled,
  });
  const { hasNextPage, isFetching, fetchNextPage } = query;

  useEffect(() => {
    if (autoFetchMore && hasNextPage && !isFetching) {
      void fetchNextPage();
    }
  }, [autoFetchMore, hasNextPage, isFetching, fetchNextPage]);

  return {
    data: query.data?.pages.flatMap((page) => page.items),
    isLoading: query.isFetching,
    error: query.error ?? undefined,
    hasMore: hasNextPage,
    fetchMore: async () => {
      await fetchNextPage();
    },
    refetch: query.refetch,
  };
}

/** Room count per status (server-side aggregation). */
export function useRoomStatusSummary() {
  return useValue<RoomStatusCount[]>("/rooms/summary");
}

/** Confirmed arrivals in [day, day + windowDays). */
export function useArrivalCount(day: string, windowDays: number) {
  return useValue<Count>("/reservations/arrivals/count", { day, windowDays });
}

/** Checked-in reservations whose check-out is `day`. */
export function useDepartureCount(day: string) {
  return useValue<Count>("/reservations/departures/count", { day });
}

export function useArrivals(day: string, windowDays: number, pageSize = 25) {
  return useList<Reservation>("/reservations/arrivals", { day, windowDays, pageSize });
}

/** All rooms ordered by number, or only the rooms in `ids` when given. */
export function useRooms(
  options: ListOptions & { ids?: readonly string[]; pageSize?: number } = {},
) {
  const { ids, pageSize = 100, ...listOptions } = options;
  return useList<Room>("/rooms", { ids, pageSize }, listOptions);
}

export function useGuests(ids: readonly string[], options: ListOptions = {}) {
  return useList<Guest>("/guests", { ids, pageSize: 100 }, options);
}

export function useHousekeepingTasks(options: ListOptions = {}) {
  return useList<HousekeepingTask>("/housekeeping-tasks", { pageSize: 25 }, options);
}
