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
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { GlassCard, CardHead } from "@/components/GlassCard";
import { DataTable } from "@/components/DataTable";
import { Pill } from "@/components/Pill";
import { StatCard } from "@/components/StatCard";
import { MonthlyRevenueChart } from "@/components/Charts/MonthlyRevenueChart";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PermissionGuard } from "@/components/PermissionGuard";
import { InvoiceFormModal } from "@/components/InvoiceFormModal";
import { useDebounce } from "@/hooks/useDebounce";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/hooks/useAuth";
import {
  deleteInvoice,
  fetchFinanceSummary,
  fetchInvoices,
  isOfflineError,
} from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import {
  formatCurrency,
  formatDate,
  formatNumber,
  invoiceStatusLabel,
  invoiceStatusTone,
} from "@/lib/format";
import { cn } from "@/lib/cn";
import type { InvoiceStatus, Invoice, ListQuery } from "@/types";

const PAGE_SIZE = 10;

const STATUS_FILTERS: { key: string; label: string; status?: InvoiceStatus }[] = [
  { key: "all", label: "All" },
  { key: "DRAFT", label: "Draft", status: "DRAFT" },
  { key: "SENT", label: "Sent", status: "SENT" },
  { key: "PAID", label: "Paid", status: "PAID" },
  { key: "OVERDUE", label: "Overdue", status: "OVERDUE" },
];

export default function FinancePage() {
  const { toast } = useToast();
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const canWrite = hasPermission("finance:write");
  const canDelete = hasPermission("finance:delete");

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([{ id: "dueDate", desc: true }]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [deleting, setDeleting] = useState<Invoice | null>(null);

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
    }),
    [page, search, sorting, activeStatus]
  );

  const summaryQ = useQuery({
    queryKey: ["finance-summary"],
    queryFn: fetchFinanceSummary,
  });
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["invoices", query],
    queryFn: () => fetchInvoices(query),
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteInvoice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["finance-summary"] });
      toast("Invoice deleted.");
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

  const baseColumns: ColumnDef<Invoice, unknown>[] = [
    {
      accessorKey: "number",
      header: "Number",
      cell: ({ row }) => (
        <span className="tnum font-bold">{row.original.number}</span>
      ),
    },
    {
      accessorKey: "clientName",
      header: "Client",
      cell: ({ row }) => <span className="text-text">{row.original.clientName}</span>,
    },
    {
      accessorKey: "amount",
      header: "Amount",
      meta: { align: "right" },
      cell: ({ row }) => (
        <span className="tnum font-semibold">
          {formatCurrency(row.original.amount)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Pill
          tone={invoiceStatusTone(row.original.status)}
          label={invoiceStatusLabel(row.original.status)}
        />
      ),
    },
    {
      accessorKey: "dueDate",
      header: "Due date",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-[12.5px] text-muted">
          {formatDate(row.original.dueDate)}
        </span>
      ),
    },
  ];

  const columns = useMemo<ColumnDef<Invoice, unknown>[]>(() => {
    if (!canWrite && !canDelete) return baseColumns;
    return [
      ...baseColumns,
      {
        id: "actions",
        header: "",
        enableSorting: false,
        meta: { align: "right" },
        cell: ({ row }) => {
          const inv = row.original;
          return (
            <div className="flex items-center justify-end gap-1.5">
              {canWrite && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(inv);
                    setFormOpen(true);
                  }}
                  aria-label={`Edit ${inv.number}`}
                  className="glass-2 grid h-8 w-8 place-items-center rounded-control text-muted transition-colors hover:text-text"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setDeleting(inv)}
                  aria-label={`Delete ${inv.number}`}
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
    <PermissionGuard perm="finance:read">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total invoiced"
          value={s ? formatCurrency(s.totalInvoiced) : "—"}
          icon={<FileText />}
          loading={summaryQ.isLoading}
        />
        <StatCard
          label="Paid"
          value={s ? formatCurrency(s.paid) : "—"}
          icon={<CheckCircle2 />}
          loading={summaryQ.isLoading}
        />
        <StatCard
          label="Outstanding"
          value={s ? formatCurrency(s.outstanding) : "—"}
          icon={<Clock />}
          loading={summaryQ.isLoading}
        />
        <StatCard
          label="Overdue"
          value={s ? formatNumber(s.overdueCount) : "—"}
          hint="invoices past due"
          icon={<AlertTriangle />}
          loading={summaryQ.isLoading}
        />
      </section>

      <GlassCard>
        <CardHead title="Monthly revenue" sub="Collected revenue per month" />
        {summaryQ.isLoading ? (
          <Skeleton className="h-[220px] w-full rounded-control" />
        ) : s && s.monthlyRevenue.length > 0 ? (
          <MonthlyRevenueChart data={s.monthlyRevenue} />
        ) : (
          <EmptyState title="No revenue data" message="Revenue will appear once invoices are paid." />
        )}
      </GlassCard>

      <GlassCard>
        <CardHead
          title="Invoices"
          sub={meta ? `${meta.total.toLocaleString()} total invoices` : "Loading…"}
          action={
            canWrite ? (
              <Button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus /> Add invoice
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

          <div className="glass-2 flex w-full max-w-[240px] items-center gap-2 rounded-control px-3 py-2 sm:ml-auto sm:w-auto">
            <Search className="h-4 w-4 flex-none text-muted" />
            <input
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                resetPage();
              }}
              placeholder="Search number / client…"
              aria-label="Search invoices"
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
          emptyMessage="No invoices match your filters."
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
        <InvoiceFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          invoice={editing}
        />
      )}

      {canDelete && (
        <ConfirmDialog
          open={Boolean(deleting)}
          title="Delete invoice"
          message={
            deleting ? `Delete ${deleting.number}? This cannot be undone.` : ""
          }
          loading={deleteMutation.isPending}
          onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </PermissionGuard>
  );
}
