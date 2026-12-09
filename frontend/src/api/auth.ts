/**
 * Authentication hooks.
 *
 * The session lives in an httpOnly cookie that JavaScript cannot read, so the
 * app asks the server who is signed in (GET /api/auth/me) instead of decoding
 * a token itself.
 */
import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiGet, apiPost } from "./client";
import type { User } from "./types";

export const ME_KEY = ["auth", "me"] as const;

/**
 * Switch the signed-in user: drop all cached hotel data from the previous
 * session, then update the current-user query in place.
 *
 * The current-user query itself must NOT be removed: App is subscribed to that
 * query object, and a removed query would be replaced by a new one App never
 * hears about (the screen would not change until a reload).
 */
export function setSessionUser(queryClient: QueryClient, user: User | null): void {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_KEY[0] });
  queryClient.setQueryData(ME_KEY, user);
}

/** The signed-in user, or null when nobody is signed in. */
export function useCurrentUser() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: async ({ signal }) => {
      try {
        return await apiGet<User>("/auth/me", undefined, signal);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return null;
        }
        throw error;
      }
    },
    staleTime: Infinity,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (credentials: { username: string; password: string }) =>
      apiPost<User>("/auth/login", credentials),
    onSuccess: (user) => setSessionUser(queryClient, user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost<void>("/auth/logout"),
    // Even if the request failed, forget all data shown to this user.
    onSettled: () => setSessionUser(queryClient, null),
  });
}
