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
  Users2,
  UserCheck,
  UserMinus,
  Wallet,
} from "lucide-react";
import { GlassCard, CardHead } from "@/components/GlassCard";
import { DataTable } from "@/components/DataTable";
import { Pill } from "@/components/Pill";
import { Avatar } from "@/components/Avatar";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PermissionGuard } from "@/components/PermissionGuard";
import { EmployeeFormModal } from "@/components/EmployeeFormModal";
import { useDebounce } from "@/hooks/useDebounce";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/hooks/useAuth";
import {
  deleteEmployee,
  fetchDepartments,
  fetchEmployees,
  fetchHrSummary,
  isOfflineError,
} from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import {
  employeeStatusLabel,
  employeeStatusTone,
  formatCurrency,
} from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Employee, EmployeeStatus, ListQuery } from "@/types";

const PAGE_SIZE = 10;

const STATUS_FILTERS: { key: string; label: string; status?: EmployeeStatus }[] = [
  { key: "all", label: "All" },
  { key: "ACTIVE", label: "Active", status: "ACTIVE" },
  { key: "ON_LEAVE", label: "On leave", status: "ON_LEAVE" },
  { key: "TERMINATED", label: "Terminated", status: "TERMINATED" },
];

const selectClass = cn(
  "glass-2 rounded-control px-3 py-2 text-[13px] text-text outline-none",
  "transition-all focus:ring-2 focus:ring-primary/60"
);

export default function HrPage() {
  const { toast } = useToast();
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const canWrite = hasPermission("hr:write");
  const canDelete = hasPermission("hr:delete");

  const [statusFilter, setStatusFilter] = useState("all");
  const [departmentId, setDepartmentId] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([{ id: "name", desc: false }]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState<Employee | null>(null);

  const search = useDebounce(searchInput, 350);
  const resetPage = () => setPage(1);

  const activeStatus = STATUS_FILTERS.find((f) => f.key === statusFilter)?.status;

  const query: ListQuery = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      sort: sorting[0]?.id,
      order: sorting[0] ? (sorting[0].desc ? "desc" : "asc") : undefined,
      status: activeStatus,
      departmentId: departmentId || undefined,
    }),
    [page, search, sorting, activeStatus, departmentId]
  );

  const summaryQ = useQuery({ queryKey: ["hr-summary"], queryFn: fetchHrSummary });
  const departmentsQ = useQuery({ queryKey: ["departments"], queryFn: fetchDepartments });
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["employees", query],
    queryFn: () => fetchEmployees(query),
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteEmployee(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      queryClient.invalidateQueries({ queryKey: ["hr-summary"] });
      toast("Employee deleted.");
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

  const baseColumns: ColumnDef<Employee, unknown>[] = [
    {
      accessorKey: "name",
      header: "Employee",
      cell: ({ row }) => {
        const e = row.original;
        return (
          <div className="flex items-center gap-2.5">
            <Avatar name={e.name} size={30} />
            <div className="min-w-0">
              <div className="truncate font-bold">{e.name}</div>
              <div className="truncate text-[11px] text-muted">{e.email}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "position",
      header: "Position",
      cell: ({ row }) => <span className="text-text">{row.original.position}</span>,
    },
    {
      accessorKey: "department",
      header: "Department",
      enableSorting: false,
      cell: ({ row }) => (
        <span className="text-[12.5px] text-muted">
          {row.original.department.name}
        </span>
      ),
    },
    {
      accessorKey: "salary",
      header: "Salary",
      meta: { align: "right" },
      cell: ({ row }) => (
        <span className="tnum font-semibold">
          {formatCurrency(row.original.salary)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Pill
          tone={employeeStatusTone(row.original.status)}
          label={employeeStatusLabel(row.original.status)}
        />
      ),
    },
  ];

  const columns = useMemo<ColumnDef<Employee, unknown>[]>(() => {
    if (!canWrite && !canDelete) return baseColumns;
    return [
      ...baseColumns,
      {
        id: "actions",
        header: "",
        enableSorting: false,
        meta: { align: "right" },
        cell: ({ row }) => {
          const e = row.original;
          return (
            <div className="flex items-center justify-end gap-1.5">
              {canWrite && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(e);
                    setFormOpen(true);
                  }}
                  aria-label={`Edit ${e.name}`}
                  className="glass-2 grid h-8 w-8 place-items-center rounded-control text-muted transition-colors hover:text-text"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setDeleting(e)}
                  aria-label={`Delete ${e.name}`}
                  className="glass-2 grid h-8 w-8 place-items-center rounded-control text-muted transition-colors hover:text-bad"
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
  }, [canWrite, canDelete]);

  const meta = data?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const s = summaryQ.data;

  return (
    <PermissionGuard perm="hr:read">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Headcount"
          value={s ? s.headcount.toLocaleString() : "—"}
          icon={<Users2 />}
          loading={summaryQ.isLoading}
        />
        <StatCard
          label="Active"
          value={s ? s.active.toLocaleString() : "—"}
          icon={<UserCheck />}
          loading={summaryQ.isLoading}
        />
        <StatCard
          label="On leave"
          value={s ? s.onLeave.toLocaleString() : "—"}
          icon={<UserMinus />}
          loading={summaryQ.isLoading}
        />
        <StatCard
          label="Avg salary"
          value={s ? formatCurrency(s.avgSalary) : "—"}
          icon={<Wallet />}
          loading={summaryQ.isLoading}
        />
      </section>

      <GlassCard>
        <CardHead
          title="Employees"
          sub={meta ? `${meta.total.toLocaleString()} total employees` : "Loading…"}
          action={
            canWrite ? (
              <Button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus /> Add employee
              </Button>
            ) : undefined
          }
        />

        <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => {
                setStatusFilter(f.key);
                resetPage();
              }}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                statusFilter === f.key
                  ? "border-primary bg-primary text-primary-fg"
                  : "border-border bg-surface-2 text-muted hover:text-text"
              )}
            >
              {f.label}
            </button>
          ))}

          <select
            aria-label="Filter by department"
            className={cn(selectClass, "ml-auto")}
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value);
              resetPage();
            }}
          >
            <option value="">All departments</option>
            {(departmentsQ.data ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <div className="glass-2 flex w-full max-w-[240px] items-center gap-2 rounded-control px-3 py-2 sm:w-auto">
            <Search className="h-4 w-4 flex-none text-muted" />
            <input
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                resetPage();
              }}
              placeholder="Search name / position…"
              aria-label="Search employees"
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
          emptyMessage="No employees match your filters."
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

      {canWrite && (
        <EmployeeFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          employee={editing}
        />
      )}

      {canDelete && (
        <ConfirmDialog
          open={Boolean(deleting)}
          title="Delete employee"
          message={
            deleting ? `Delete ${deleting.name}? This cannot be undone.` : ""
          }
          loading={deleteMutation.isPending}
          onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </PermissionGuard>
  );
}
