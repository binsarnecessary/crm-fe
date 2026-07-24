import { describe, it, expect, beforeEach } from "vitest";
import { AxiosError } from "axios";
import {
  isOfflineError,
  withFallback,
  getOfflineMode,
  setOfflineMode,
} from "@/lib/services";

/** Build an axios-like error that has a `request` but no `response`. */
function offlineAxiosError(): AxiosError {
  const err = new AxiosError("Network Error", "ERR_NETWORK");
  err.request = {};
  err.response = undefined;
  return err;
}

/** Build an axios-like error that carries a server `response` (e.g. 404). */
function responseAxiosError(): AxiosError {
  const err = new AxiosError("Not Found", "ERR_BAD_REQUEST");
  err.request = {};
  // Minimal response object — only `response` presence matters here.
  err.response = {
    status: 404,
    statusText: "Not Found",
    data: {},
    headers: {},
    config: {} as never,
  };
  return err;
}

describe("isOfflineError", () => {
  it("returns true for an axios error with request but no response", () => {
    expect(isOfflineError(offlineAxiosError())).toBe(true);
  });

  it("returns false for an axios error that has a response", () => {
    expect(isOfflineError(responseAxiosError())).toBe(false);
  });

  it("returns false for a plain (non-axios) error", () => {
    expect(isOfflineError(new Error("boom"))).toBe(false);
  });
});

describe("withFallback", () => {
  beforeEach(() => {
    setOfflineMode(false);
  });

  it("returns the wrapped value when the fn succeeds", async () => {
    const result = await withFallback(
      async () => "live",
      () => "mock"
    );
    expect(result).toBe("live");
    expect(getOfflineMode()).toBe(false);
  });

  it("resolves to the mock value when the fn throws an offline error", async () => {
    const result = await withFallback(
      async () => {
        throw offlineAxiosError();
      },
      () => "mock"
    );
    expect(result).toBe("mock");
    expect(getOfflineMode()).toBe(true);
  });

  it("re-throws real (non-offline) API errors", async () => {
    await expect(
      withFallback(
        async () => {
          throw responseAxiosError();
        },
        () => "mock"
      )
    ).rejects.toBeInstanceOf(AxiosError);
  });
});
