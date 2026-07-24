import { describe, it, expect } from "vitest";
import { hasPermission } from "@/lib/permissions";
import type { Permission } from "@/types";

describe("hasPermission", () => {
  it("grants a scoped permission via a domain wildcard (users:* -> users:read)", () => {
    const perms = ["users:*"] as unknown as Permission[];
    expect(hasPermission(perms, "users:read")).toBe(true);
    expect(hasPermission(perms, "users:delete")).toBe(true);
  });

  it("does NOT grant contacts:delete for a typical STAFF permission set", () => {
    const staff: Permission[] = [
      "contacts:read",
      "deals:read",
      "reports:read",
    ];
    expect(hasPermission(staff, "contacts:delete")).toBe(false);
    // Sanity: it still grants what STAFF actually has.
    expect(hasPermission(staff, "contacts:read")).toBe(true);
  });

  it("grants everything for a global wildcard (ADMIN/super-user)", () => {
    const admin = ["*"] as unknown as Permission[];
    expect(hasPermission(admin, "finance:delete")).toBe(true);
  });

  it("requires every permission when given an array (AND semantics)", () => {
    const perms: Permission[] = ["contacts:read", "deals:read"];
    expect(hasPermission(perms, ["contacts:read", "deals:read"])).toBe(true);
    expect(hasPermission(perms, ["contacts:read", "deals:delete"])).toBe(false);
  });

  it("returns false for empty/undefined grants", () => {
    expect(hasPermission(undefined, "users:read")).toBe(false);
    expect(hasPermission([], "users:read")).toBe(false);
  });
});
