import type { Permission } from "@/types";

/**
 * Pure permission check shared by the auth context and tests.
 *
 * Supports:
 *  - exact matches (`users:read`)
 *  - per-domain wildcards (`users:*` grants any `users:...`)
 *  - a global wildcard (`*`, e.g. a super-admin) that grants everything.
 *
 * Every requested permission must be satisfied (AND semantics).
 */
export function hasPermission(
  granted: readonly Permission[] | undefined | null,
  wanted: Permission | Permission[]
): boolean {
  const perms = (granted ?? []) as readonly string[];
  // Global wildcard: an ADMIN/super-user with "*" is granted everything.
  if (perms.includes("*")) return true;
  const list = Array.isArray(wanted) ? wanted : [wanted];
  return list.every((p) => {
    if (perms.includes(p)) return true;
    const [domain] = p.split(":");
    return perms.includes(`${domain}:*`);
  });
}
