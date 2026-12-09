import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiGet, apiPost, parseJson, toQueryString } from "./client";

describe("toQueryString", () => {
  it("repeats array keys and skips undefined values", () => {
    expect(toQueryString({ ids: ["a", "b"], pageSize: 25, cursor: undefined })).toBe(
      "?ids=a&ids=b&pageSize=25",
    );
  });
  it("returns an empty string when there are no params", () => {
    expect(toQueryString()).toBe("");
    expect(toQueryString({ cursor: undefined })).toBe("");
  });
});

describe("parseJson", () => {
  it("turns JSON nulls into missing fields", () => {
    const parsed = parseJson<{ items: { roomId: string; floor?: number }[]; nextCursor?: string }>(
      '{"items":[{"roomId":"r1","floor":null}],"nextCursor":null}',
    );
    expect(parsed).toEqual({ items: [{ roomId: "r1" }] });
    expect(parsed.nextCursor).toBeUndefined();
  });
});

describe("apiGet", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it("calls the same-origin /api path with query params", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"count":3}', { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiGet("/reservations/departures/count", { day: "2026-12-08" })).resolves.toEqual(
      { count: 3 },
    );
    expect(fetchMock.mock.calls[0][0]).toBe("/api/reservations/departures/count?day=2026-12-08");
  });
  it("sends cookies and posts JSON bodies", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiPost("/auth/login", { username: "a", password: "b" })).resolves.toBeUndefined();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/auth/login");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("include");
    expect(init.body).toBe('{"username":"a","password":"b"}');
    expect(init.headers).toMatchObject({ "Content-Type": "application/json" });
  });
  it("throws ApiError with the status code in the message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 403, statusText: "Forbidden" })),
    );
    const error = await apiGet("/rooms").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(403);
    expect((error as ApiError).message).toBe("403 Forbidden");
  });
});
