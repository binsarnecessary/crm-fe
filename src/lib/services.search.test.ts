import { describe, it, expect, vi, beforeEach } from "vitest";
import { AxiosError } from "axios";

// Mock the axios instance used by services.
vi.mock("@/lib/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}));

import api from "@/lib/api";
import {
  search,
  markAllNotificationsRead,
  setOfflineMode,
  getOfflineMode,
} from "@/lib/services";
import type { SearchResults } from "@/types";

const mockedGet = api.get as unknown as ReturnType<typeof vi.fn>;
const mockedPatch = api.patch as unknown as ReturnType<typeof vi.fn>;

function offlineError(): AxiosError {
  const err = new AxiosError("Network Error", "ERR_NETWORK");
  err.request = {};
  err.response = undefined;
  return err;
}

const EMPTY: SearchResults = {
  contacts: [],
  deals: [],
  employees: [],
  products: [],
  invoices: [],
  users: [],
};

describe("search", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setOfflineMode(false);
  });

  it("returns empty groups for a blank query without hitting the API", async () => {
    const res = await search("   ");
    expect(res).toEqual(EMPTY);
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it("returns the API results for a real query", async () => {
    mockedGet.mockResolvedValueOnce({
      data: {
        contacts: [{ id: "c1", name: "Acme", company: "Acme Inc." }],
        deals: [{ id: "d1", title: "Renewal", stage: "LEAD" }],
      },
    });
    const res = await search("acme");
    expect(mockedGet).toHaveBeenCalledWith("/search", { params: { q: "acme" } });
    expect(res.contacts).toHaveLength(1);
    expect(res.deals).toHaveLength(1);
    // Groups the backend omitted are normalized to empty arrays.
    expect(res.users).toEqual([]);
    expect(res.products).toEqual([]);
  });

  it("falls back to empty groups when the backend is unreachable", async () => {
    mockedGet.mockRejectedValueOnce(offlineError());
    const res = await search("acme");
    expect(res).toEqual(EMPTY);
    expect(getOfflineMode()).toBe(true);
  });
});

describe("markAllNotificationsRead", () => {
  beforeEach(() => vi.clearAllMocks());

  it("PATCHes the read-all endpoint", async () => {
    mockedPatch.mockResolvedValueOnce({ status: 204 });
    await markAllNotificationsRead();
    expect(mockedPatch).toHaveBeenCalledWith("/notifications/read-all");
  });
});
