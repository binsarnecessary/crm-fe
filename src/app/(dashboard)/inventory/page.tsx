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
  Boxes,
  DollarSign,
  AlertTriangle,
} from "lucide-react";
import { GlassCard, CardHead } from "@/components/GlassCard";
import { DataTable } from "@/components/DataTable";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PermissionGuard } from "@/components/PermissionGuard";
import { ProductFormModal } from "@/components/ProductFormModal";
import { useDebounce } from "@/hooks/useDebounce";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/hooks/useAuth";
import {
  deleteProduct,
  fetchInventorySummary,
  fetchProducts,
  isOfflineError,
} from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { ListQuery, Product } from "@/types";

const PAGE_SIZE = 10;

const selectClass = cn(
  "glass-2 rounded-control px-3 py-2 text-[13px] text-text outline-none",
  "transition-all focus:ring-2 focus:ring-primary/60"
);

export default function InventoryPage() {
  const { toast } = useToast();
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const canWrite = hasPermission("inventory:write");
  const canDelete = hasPermission("inventory:delete");

  const [category, setCategory] = useState("");
  const [lowStock, setLowStock] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([{ id: "name", desc: false }]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const search = useDebounce(searchInput, 350);
  const resetPage = () => setPage(1);

  const query: ListQuery = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      sort: sorting[0]?.id,
      order: sorting[0] ? (sorting[0].desc ? "desc" : "asc") : undefined,
      category: category || undefined,
      lowStock: lowStock || undefined,
    }),
    [page, search, sorting, category, lowStock]
  );

  const summaryQ = useQuery({
    queryKey: ["inventory-summary"],
    queryFn: fetchInventorySummary,
  });
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["products", query],
    queryFn: () => fetchProducts(query),
    placeholderData: keepPreviousData,
  });

  const categories = useMemo(
    () => (summaryQ.data?.byCategory ?? []).map((c) => c.category),
    [summaryQ.data]
  );

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-summary"] });
      toast("Product deleted.");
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

  const baseColumns: ColumnDef<Product, unknown>[] = [
    {
      accessorKey: "sku",
      header: "SKU",
      cell: ({ row }) => (
        <span className="tnum text-[12.5px] font-semibold text-muted">
          {row.original.sku}
        </span>
      ),
    },
    {
      accessorKey: "name",
      header: "Product",
      cell: ({ row }) => <span className="font-bold">{row.original.name}</span>,
    },
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ row }) => (
        <span className="text-[12.5px] text-muted">{row.original.category}</span>
      ),
    },
    {
      accessorKey: "price",
      header: "Price",
      meta: { align: "right" },
      cell: ({ row }) => (
        <span className="tnum font-semibold">
          {formatCurrency(row.original.price)}
        </span>
      ),
    },
    {
      accessorKey: "stock",
      header: "Stock",
      meta: { align: "right" },
      cell: ({ row }) => {
        const p = row.original;
        const low = p.stock <= p.reorderLevel;
        return (
          <div className="flex items-center justify-end gap-2">
            <span className="tnum font-semibold">{formatNumber(p.stock)}</span>
            {low && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--warn-bg)] px-2 py-[2px] text-[10px] font-extrabold text-warn">
                <AlertTriangle className="h-3 w-3" /> Low
              </span>
            )}
          </div>
        );
      },
    },
  ];

  const columns = useMemo<ColumnDef<Product, unknown>[]>(() => {
    if (!canWrite && !canDelete) return baseColumns;
    return [
      ...baseColumns,
      {
        id: "actions",
        header: "",
        enableSorting: false,
        meta: { align: "right" },
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="flex items-center justify-end gap-1.5">
              {canWrite && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(p);
                    setFormOpen(true);
                  }}
                  aria-label={`Edit ${p.name}`}
                  className="glass-2 grid h-8 w-8 place-items-center rounded-control text-muted transition-colors hover:text-text"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setDeleting(p)}
                  aria-label={`Delete ${p.name}`}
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
    <PermissionGuard perm="inventory:read">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total products"
          value={s ? formatNumber(s.totalProducts) : "—"}
          icon={<Boxes />}
          loading={summaryQ.isLoading}
        />
        <StatCard
          label="Stock value"
          value={s ? formatCurrency(s.totalStockValue) : "—"}
          icon={<DollarSign />}
          loading={summaryQ.isLoading}
        />
        <StatCard
          label="Low stock"
          value={s ? formatNumber(s.lowStockCount) : "—"}
          hint="items at or below reorder level"
          icon={<AlertTriangle />}
          loading={summaryQ.isLoading}
        />
      </section>

      <GlassCard>
        <CardHead
          title="Products"
          sub={meta ? `${meta.total.toLocaleString()} total products` : "Loading…"}
          action={
            canWrite ? (
              <Button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus /> Add product
              </Button>
            ) : undefined
          }
        />

        <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by category"
            className={selectClass}
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              resetPage();
            }}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setLowStock((v) => !v);
              resetPage();
            }}
            aria-pressed={lowStock}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
              lowStock
                ? "border-warn bg-[var(--warn-bg)] text-warn"
                : "border-border bg-surface-2 text-muted hover:text-text"
            )}
          >
            <AlertTriangle className="h-3.5 w-3.5" /> Low stock only
          </button>

          <div className="glass-2 flex w-full max-w-[240px] items-center gap-2 rounded-control px-3 py-2 sm:ml-auto sm:w-auto">
            <Search className="h-4 w-4 flex-none text-muted" />
            <input
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                resetPage();
              }}
              placeholder="Search SKU / name…"
              aria-label="Search products"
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
          emptyMessage="No products match your filters."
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
        <ProductFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          product={editing}
        />
      )}

      {canDelete && (
        <ConfirmDialog
          open={Boolean(deleting)}
          title="Delete product"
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
