"use client";

import { useMemo, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { ColumnDef, SortingState } from "@tanstack/react-table";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Check,
  Minus,
} from "lucide-react";
import { GlassCard, CardHead } from "@/components/GlassCard";
import { DataTable } from "@/components/DataTable";
import { RoleBadge } from "@/components/RoleBadge";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PermissionGuard } from "@/components/PermissionGuard";
import { UserFormModal } from "@/components/UserFormModal";
import { useDebounce } from "@/hooks/useDebounce";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/hooks/useAuth";
import { deleteUser, fetchUsers, isOfflineError } from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { ListQuery, Permission, Role, User } from "@/types";

const PAGE_SIZE = 10;

/* -------- Static RBAC matrix (mirrors the API contract) -------- */
const ROLES: Role[] = ["ADMIN", "MANAGER", "STAFF"];

const PERMISSION_GROUPS: { label: string; perms: Permission[] }[] = [
  { label: "Contacts", perms: ["contacts:read", "contacts:write", "contacts:delete"] },
  { label: "Deals", perms: ["deals:read", "deals:write", "deals:delete"] },
  { label: "HRIS", perms: ["hr:read", "hr:write", "hr:delete"] },
  { label: "Inventory", perms: ["inventory:read", "inventory:write", "inventory:delete"] },
  { label: "Finance", perms: ["finance:read", "finance:write", "finance:delete"] },
  { label: "Users", perms: ["users:read", "users:write", "users:delete"] },
  { label: "Reports & analytics", perms: ["reports:read", "analytics:read"] },
  { label: "Audit log", perms: ["audit:read"] },
];

const GRANTS: Record<Role, (p: Permission) => boolean> = {
  ADMIN: () => true,
  MANAGER: (p) =>
    p.startsWith("contacts:") ||
    p.startsWith("deals:") ||
    p === "reports:read" ||
    p === "analytics:read" ||
    p === "hr:read" ||
    p === "inventory:read" ||
    p === "inventory:write" ||
    p === "finance:read" ||
    p === "finance:write",
  STAFF: (p) =>
    p === "contacts:read" ||
    p === "contacts:write" ||
    p === "deals:read" ||
    p === "analytics:read" ||
    p === "inventory:read" ||
    p === "finance:read",
};

/** Coarse grant level per group, shown as one cell in the matrix. */
type Level = "full" | "partial" | "none";
function groupLevel(role: Role, perms: Permission[]): Level {
  const granted = perms.filter((p) => GRANTS[role](p)).length;
  if (granted === 0) return "none";
  if (granted === perms.length) return "full";
  return "partial";
}

export default function UsersRolesPage() {
  const { toast } = useToast();
  const { user: currentUser, hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const canWrite = hasPermission("users:write");
  const canDelete = hasPermission("users:delete");

  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);

  const search = useDebounce(searchInput, 350);
  const resetPage = () => setPage(1);

  const query: ListQuery = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      sort: sorting[0]?.id,
      order: sorting[0] ? (sorting[0].desc ? "desc" : "asc") : undefined,
    }),
    [page, search, sorting]
  );

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["users", query],
    queryFn: () => fetchUsers(query),
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast("User deleted.");
      setDeleting(null);
    },
    onError: (err) =>
      toast(
        isOfflineError(err)
          ? "Mode demo: perubahan tidak tersimpan."
          : getErrorMessage(err),
        "error"
      ),
  });

  const baseColumns: ColumnDef<User, unknown>[] = [
    {
      accessorKey: "name",
      header: "User",
      cell: ({ row }) => {
        const u = row.original;
        return (
          <div className="flex items-center gap-2.5">
            <Avatar name={u.name} size={30} />
            <div className="min-w-0">
              <div className="truncate font-bold">{u.name}</div>
              <div className="truncate text-[11px] text-muted">{u.email}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => (
        <span className="text-[12.5px] text-muted">{row.original.email}</span>
      ),
    },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => <RoleBadge role={row.original.role} />,
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-[12.5px] text-muted">
          {row.original.createdAt ? formatDate(row.original.createdAt) : "—"}
        </span>
      ),
    },
  ];

  const columns = useMemo<ColumnDef<User, unknown>[]>(() => {
    if (!canWrite && !canDelete) return baseColumns;
    return [
      ...baseColumns,
      {
        id: "actions",
        header: "",
        enableSorting: false,
        meta: { align: "right" },
        cell: ({ row }) => {
          const u = row.original;
          const isSelf = currentUser?.id === u.id;
          return (
            <div className="flex items-center justify-end gap-1.5">
              {canWrite && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(u);
                    setFormOpen(true);
                  }}
                  aria-label={`Edit ${u.name}`}
                  className="glass-2 grid h-8 w-8 place-items-center rounded-control text-muted transition-colors hover:text-text"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setDeleting(u)}
                  disabled={isSelf}
                  aria-label={`Delete ${u.name}`}
                  title={isSelf ? "You cannot delete your own account" : undefined}
                  className="glass-2 grid h-8 w-8 place-items-center rounded-control text-muted transition-colors hover:text-bad disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        },
      },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canWrite, canDelete, currentUser?.id]);

  const meta = data?.meta;
  const totalPages = meta?.totalPages ?? 1;

  return (
    <PermissionGuard perm="users:read">
      <GlassCard>
        <CardHead
          title="Users & Roles"
          sub={meta ? `${meta.total.toLocaleString()} total users` : "Loading…"}
          action={
            canWrite ? (
              <Button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus /> Add user
              </Button>
            ) : undefined
          }
        />

        <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
          <div className="glass-2 flex w-full max-w-[280px] items-center gap-2 rounded-control px-3 py-2 sm:ml-auto sm:w-auto">
            <Search className="h-4 w-4 flex-none text-muted" />
            <input
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                resetPage();
              }}
              placeholder="Search name / email…"
              aria-label="Search users"
              className="w-full border-none bg-transparent text-[13px] text-text outline-none placeholder:text-muted"
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={data?.data ?? []}
          sorting={sorting}
          onSortingChange={(updater) => {
            setSorting(updater);
            resetPage();
          }}
          loading={isLoading}
          pageSize={PAGE_SIZE}
          emptyMessage="No users match your search."
        />

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-muted">
          <span>
            {meta && meta.total > 0
              ? `Showing ${(meta.page - 1) * meta.limit + 1}–${Math.min(
                  meta.page * meta.limit,
                  meta.total
                )} of ${meta.total.toLocaleString()}`
              : "No results"}
            {isFetching && !isLoading ? " · updating…" : ""}
          </span>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="glass grid h-8 w-8 place-items-center rounded-control disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-semibold">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="glass grid h-8 w-8 place-items-center rounded-control disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </GlassCard>

      {/* RBAC matrix */}
      <GlassCard>
        <CardHead
          title="Role permissions"
          sub="Read-only access matrix across permission groups"
        />
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr>
                <th className="border-b border-border px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.05em] text-muted">
                  Permission group
                </th>
                {ROLES.map((r) => (
                  <th
                    key={r}
                    className="border-b border-border px-3 py-2.5 text-center"
                  >
                    <RoleBadge role={r} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_GROUPS.map((group) => (
                <tr key={group.label} className="hover:bg-surface-2">
                  <td className="border-b border-[var(--grid-line)] px-3 py-2.5">
                    <div className="font-semibold">{group.label}</div>
                    <div className="text-[11px] text-muted">
                      {group.perms.join(", ")}
                    </div>
                  </td>
                  {ROLES.map((r) => {
                    const level = groupLevel(r, group.perms);
                    return (
                      <td
                        key={r}
                        className="border-b border-[var(--grid-line)] px-3 py-2.5 text-center"
                      >
                        {level === "full" ? (
                          <Check className="mx-auto h-4 w-4 text-good" />
                        ) : level === "partial" ? (
                          <span
                            className={cn(
                              "inline-block rounded-full px-2 py-[2px] text-[10px] font-extrabold",
                              "bg-[var(--warn-bg)] text-warn"
                            )}
                          >
                            Partial
                          </span>
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-muted/50" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {canWrite && (
        <UserFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          user={editing}
        />
      )}

      {canDelete && (
        <ConfirmDialog
          open={Boolean(deleting)}
          title="Delete user"
          message={
            deleting
              ? `Delete ${deleting.name}? This cannot be undone.`
              : ""
          }
          loading={deleteMutation.isPending}
          onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </PermissionGuard>
  );
}
