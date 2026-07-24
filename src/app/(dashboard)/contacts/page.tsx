"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ColumnDef, SortingState } from "@tanstack/react-table";
import {
  Search,
  FileSpreadsheet,
  FileDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import { GlassCard, CardHead } from "@/components/GlassCard";
import { DataTable } from "@/components/DataTable";
import { Pill } from "@/components/Pill";
import { RoleBadge } from "@/components/RoleBadge";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/Button";
import { ContactFormModal } from "@/components/ContactFormModal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useDebounce } from "@/hooks/useDebounce";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/hooks/useAuth";
import {
  deleteContact,
  exportContactsPdf,
  exportContactsXlsx,
  fetchContacts,
} from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import { formatCurrency, timeAgo } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Contact, DealStage, ListQuery } from "@/types";

type FilterKey = "all" | "won" | "open" | "lost";

const FILTERS: { key: FilterKey; label: string; stage?: DealStage }[] = [
  { key: "all", label: "All" },
  { key: "won", label: "Won", stage: "WON" },
  { key: "open", label: "Open" },
  { key: "lost", label: "Lost", stage: "LOST" },
];

const PAGE_SIZE = 10;

const baseColumns: ColumnDef<Contact, unknown>[] = [
  {
    accessorKey: "name",
    header: "Contact",
    cell: ({ row }) => {
      const c = row.original;
      return (
        <div className="flex items-center gap-2.5">
          <Avatar name={c.name} size={30} />
          <div className="min-w-0">
            <div className="truncate font-bold">{c.name}</div>
            <div className="truncate text-[11px] text-muted">{c.email}</div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "company",
    header: "Company",
    cell: ({ row }) => <span className="text-text">{row.original.company}</span>,
  },
  {
    accessorKey: "stage",
    header: "Stage",
    cell: ({ row }) => <Pill stage={row.original.stage} />,
  },
  {
    accessorKey: "owner",
    header: "Owner",
    enableSorting: false,
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <span className="text-[12.5px]">{row.original.owner.name}</span>
        <RoleBadge role={row.original.owner.role} />
      </div>
    ),
  },
  {
    accessorKey: "value",
    header: "Value",
    meta: { align: "right" },
    cell: ({ row }) => (
      <span className="tnum font-semibold">
        {formatCurrency(row.original.value)}
      </span>
    ),
  },
  {
    accessorKey: "lastActivityAt",
    header: "Last activity",
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-[12.5px] text-muted">
        {timeAgo(row.original.lastActivityAt)}
      </span>
    ),
  },
];

export default function ContactsPage() {
  const { toast } = useToast();
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const canWrite = hasPermission("contacts:write");
  const canDelete = hasPermission("contacts:delete");

  const [filter, setFilter] = useState<FilterKey>("all");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "lastActivityAt", desc: true },
  ]);
  const [exporting, setExporting] = useState<"xlsx" | "pdf" | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);

  const search = useDebounce(searchInput, 350);

  const activeFilter = FILTERS.find((f) => f.key === filter);

  const query: ListQuery = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      sort: sorting[0]?.id,
      order: sorting[0] ? (sorting[0].desc ? "desc" : "asc") : undefined,
      stage: activeFilter?.stage,
    }),
    [page, search, sorting, activeFilter]
  );

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["contacts", query],
    queryFn: () => fetchContacts(query),
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteContact(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      toast("Contact deleted.");
      setDeleting(null);
    },
    onError: (err) => toast(getErrorMessage(err), "error"),
  });

  const columns = useMemo<ColumnDef<Contact, unknown>[]>(() => {
    if (!canWrite && !canDelete) return baseColumns;
    return [
      ...baseColumns,
      {
        id: "actions",
        header: "",
        enableSorting: false,
        meta: { align: "right" },
        cell: ({ row }) => {
          const c = row.original;
          return (
            <div className="flex items-center justify-end gap-1.5">
              {canWrite && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(c);
                    setFormOpen(true);
                  }}
                  aria-label={`Edit ${c.name}`}
                  className="glass-2 grid h-8 w-8 place-items-center rounded-control text-muted transition-colors hover:text-text"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setDeleting(c)}
                  aria-label={`Delete ${c.name}`}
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
  }, [canWrite, canDelete]);

  const meta = data?.meta;
  const totalPages = meta?.totalPages ?? 1;

  const resetPage = () => setPage(1);

  const handleExport = async (kind: "xlsx" | "pdf") => {
    setExporting(kind);
    try {
      if (kind === "xlsx") await exportContactsXlsx(query);
      else await exportContactsPdf(query);
      toast(`Exported contacts to ${kind.toUpperCase()}.`);
    } catch (err) {
      toast(getErrorMessage(err), "error");
    } finally {
      setExporting(null);
    }
  };

  return (
    <GlassCard>
      <CardHead
        title="Contacts & Deals"
        sub={
          meta
            ? `${meta.total.toLocaleString()} total contacts`
            : "Loading…"
        }
        action={
          canWrite ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus /> Add contact
            </Button>
          ) : undefined
        }
      />

      {/* Toolbar */}
      <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => {
              setFilter(f.key);
              resetPage();
            }}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
              filter === f.key
                ? "border-primary bg-primary text-primary-fg"
                : "border-border bg-surface-2 text-muted hover:text-text"
            )}
          >
            {f.label}
          </button>
        ))}

        <div className="glass-2 ml-auto flex w-full max-w-[240px] items-center gap-2 rounded-control px-3 py-2 sm:w-auto">
          <Search className="h-4 w-4 flex-none text-muted" />
          <input
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              resetPage();
            }}
            placeholder="Search name / company…"
            aria-label="Search contacts"
            className="w-full border-none bg-transparent text-[13px] text-text outline-none placeholder:text-muted"
          />
        </div>

        <Button
          variant="outline"
          onClick={() => handleExport("xlsx")}
          loading={exporting === "xlsx"}
        >
          <FileSpreadsheet /> Excel
        </Button>
        <Button
          onClick={() => handleExport("pdf")}
          loading={exporting === "pdf"}
        >
          <FileDown /> PDF
        </Button>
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
        emptyMessage="No contacts match your filters."
      />

      {/* Footer / pagination */}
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
          {buildPageList(page, totalPages).map((p, i) =>
            p === "…" ? (
              <span key={`e${i}`} className="px-1.5">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => setPage(p as number)}
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-control text-xs font-bold",
                  p === page
                    ? "bg-primary text-primary-fg"
                    : "glass hover:brightness-105"
                )}
              >
                {p}
              </button>
            )
          )}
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

      {canWrite && (
        <ContactFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          contact={editing}
        />
      )}

      {canDelete && (
        <ConfirmDialog
          open={Boolean(deleting)}
          title="Delete contact"
          message={
            deleting
              ? `Delete ${deleting.name}? This also removes their deals and cannot be undone.`
              : ""
          }
          loading={deleteMutation.isPending}
          onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </GlassCard>
  );
}

/** Compact pagination window with ellipses. */
function buildPageList(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("…");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("…");
  pages.push(total);
  return pages;
}
