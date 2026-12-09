/**
 * Minimal fetch wrapper for the FastAPI backend.
 *
 * By default requests go to same-origin `/api/...`: the Vite dev server and the
 * production web server proxy that path to the backend. Set VITE_API_URL only
 * when the API is hosted on a different origin.
 */

const API_BASE: string = import.meta.env.VITE_API_URL ?? "";

export type QueryValue = string | number | undefined | readonly string[];
export type QueryParams = Record<string, QueryValue>;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Build a query string. Arrays become repeated keys (?ids=a&ids=b); undefined is skipped. */
export function toQueryString(params: QueryParams = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) {
      continue;
    }
    if (Array.isArray(value)) {
      value.forEach((item) => search.append(key, item));
    } else {
      search.append(key, String(value));
    }
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

/** Parse JSON and drop null fields, so optional values are `undefined` as the UI expects. */
export function parseJson<T>(text: string): T {
  return JSON.parse(text, (_key, value: unknown) => (value === null ? undefined : value)) as T;
}

async function request<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    // Send the httpOnly session cookie (also when VITE_API_URL is another origin).
    credentials: "include",
    headers: { Accept: "application/json", ...init.headers },
  });
  if (!response.ok) {
    // The status code stays in the message: the UI detects 403 from it.
    throw new ApiError(`${response.status} ${response.statusText}`.trim(), response.status);
  }
  const text = await response.text();
  return (text ? parseJson<T>(text) : undefined) as T;
}

export function apiGet<T>(path: string, params?: QueryParams, signal?: AbortSignal): Promise<T> {
  return request<T>(`${API_BASE}/api${path}${toQueryString(params)}`, { signal });
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(`${API_BASE}/api${path}`, {
    method: "POST",
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
