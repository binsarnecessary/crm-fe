"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Building2 } from "lucide-react";
import { GlassCard, CardHead } from "@/components/GlassCard";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { PermissionGuard } from "@/components/PermissionGuard";
import { DealFormModal } from "@/components/DealFormModal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/hooks/useAuth";
import { deleteDeal, fetchDeals, updateDeal } from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import { formatCurrency, stageLabel } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Deal, DealStage, ListQuery, Paginated } from "@/types";

const STAGE_ORDER: DealStage[] = [
  "LEAD",
  "QUALIFIED",
  "PROPOSAL",
  "NEGOTIATION",
  "WON",
  "LOST",
];

/** Accent color per stage, used for the column dot and card accent bar. */
const STAGE_ACCENT: Record<DealStage, string> = {
  LEAD: "var(--accent)",
  QUALIFIED: "#7c3aed",
  PROPOSAL: "var(--primary)",
  NEGOTIATION: "var(--warn)",
  WON: "var(--good)",
  LOST: "var(--bad)",
};

const DEALS_QUERY: ListQuery = { page: 1, limit: 200 };
const DEALS_KEY = ["deals", DEALS_QUERY] as const;

export default function DealsPage() {
  const { toast } = useToast();
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const canWrite = hasPermission("deals:write");
  const canDelete = hasPermission("deals:delete");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  const [dragOverStage, setDragOverStage] = useState<DealStage | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: DEALS_KEY,
    queryFn: () => fetchDeals(DEALS_QUERY),
  });

  const deals = data?.data ?? [];

  const grouped = useMemo(() => {
    const map: Record<DealStage, Deal[]> = {
      LEAD: [],
      QUALIFIED: [],
      PROPOSAL: [],
      NEGOTIATION: [],
      WON: [],
      LOST: [],
    };
    for (const d of deals) map[d.stage]?.push(d);
    return map;
  }, [deals]);

  const moveMutation = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: DealStage }) =>
      updateDeal(id, { stage }),
    onMutate: async ({ id, stage }) => {
      await queryClient.cancelQueries({ queryKey: DEALS_KEY });
      const prev = queryClient.getQueryData<Paginated<Deal>>(DEALS_KEY);
      if (prev) {
        queryClient.setQueryData<Paginated<Deal>>(DEALS_KEY, {
          ...prev,
          data: prev.data.map((d) => (d.id === id ? { ...d, stage } : d)),
        });
      }
      return { prev };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(DEALS_KEY, ctx.prev);
      toast(getErrorMessage(err), "error");
    },
    onSuccess: () => toast("Deal moved."),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["deals"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDeal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deals"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      toast("Deal deleted.");
      setDeleting(null);
    },
    onError: (err) => toast(getErrorMessage(err), "error"),
  });

  const handleDrop = (stage: DealStage, dealId: string) => {
    setDragOverStage(null);
    const deal = deals.find((d) => d.id === dealId);
    if (!deal || deal.stage === stage) return;
    moveMutation.mutate({ id: dealId, stage });
  };

  return (
    <PermissionGuard perm="deals:read">
      <GlassCard>
        <CardHead
          title="Deals pipeline"
          sub="Drag deals between stages to update them"
          action={
            canWrite ? (
              <Button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus /> Add deal
              </Button>
            ) : undefined
          }
        />

        <div className="-mx-1 flex gap-3.5 overflow-x-auto px-1 pb-2">
          {STAGE_ORDER.map((stage) => {
            const stageDeals = grouped[stage];
            const total = stageDeals.reduce((sum, d) => sum + d.value, 0);
            const accent = STAGE_ACCENT[stage];
            return (
              <div
                key={stage}
                onDragOver={
                  canWrite
                    ? (e) => {
                        e.preventDefault();
                        setDragOverStage(stage);
                      }
                    : undefined
                }
                onDragLeave={() => setDragOverStage((s) => (s === stage ? null : s))}
                onDrop={
                  canWrite
                    ? (e) => {
                        e.preventDefault();
                        handleDrop(stage, e.dataTransfer.getData("text/plain"));
                      }
                    : undefined
                }
                className={cn(
                  "glass-2 flex w-[268px] min-w-[268px] flex-col rounded-card p-3 transition-colors",
                  dragOverStage === stage && "ring-2 ring-primary/60"
                )}
              >
                <div className="mb-3 flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 flex-none rounded-full"
                    style={{ background: accent }}
                    aria-hidden
                  />
                  <span className="text-[13px] font-bold">
                    {stageLabel(stage)}
                  </span>
                  <span className="glass grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold text-muted">
                    {stageDeals.length}
                  </span>
                  <span className="tnum ml-auto text-[11.5px] font-semibold text-muted">
                    {formatCurrency(total)}
                  </span>
                </div>

                <div className="flex min-h-[80px] flex-1 flex-col gap-2.5">
                  {isLoading ? (
                    Array.from({ length: 2 }).map((_, i) => (
                      <Skeleton key={i} className="h-[92px] w-full rounded-control" />
                    ))
                  ) : stageDeals.length === 0 ? (
                    <div className="grid flex-1 place-items-center rounded-control border border-dashed border-border py-6 text-center text-[11.5px] text-muted">
                      No deals
                    </div>
                  ) : (
                    stageDeals.map((deal) => (
                      <DealCard
                        key={deal.id}
                        deal={deal}
                        accent={accent}
                        draggable={canWrite}
                        canWrite={canWrite}
                        canDelete={canDelete}
                        onEdit={() => {
                          setEditing(deal);
                          setFormOpen(true);
                        }}
                        onDelete={() => setDeleting(deal)}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>

      {canWrite && (
        <DealFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          deal={editing}
        />
      )}

      {canDelete && (
        <ConfirmDialog
          open={Boolean(deleting)}
          title="Delete deal"
          message={
            deleting
              ? `Delete "${deleting.title}"? This cannot be undone.`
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

interface DealCardProps {
  deal: Deal;
  accent: string;
  draggable: boolean;
  canWrite: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

function DealCard({
  deal,
  accent,
  draggable,
  canWrite,
  canDelete,
  onEdit,
  onDelete,
}: DealCardProps) {
  const [dragging, setDragging] = useState(false);
  return (
    <div
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", deal.id);
        e.dataTransfer.effectAllowed = "move";
        setDragging(true);
      }}
      onDragEnd={() => setDragging(false)}
      className={cn(
        "glass group relative rounded-control p-3 pl-3.5 shadow-glass transition-all",
        draggable && "cursor-grab active:cursor-grabbing",
        dragging && "opacity-50"
      )}
    >
      <span
        className="absolute inset-y-2 left-0 w-1 rounded-full"
        style={{ background: accent }}
        aria-hidden
      />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 text-[13px] font-bold leading-snug">
          {deal.title}
        </div>
        {(canWrite || canDelete) && (
          <div className="flex flex-none items-center gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
            {canWrite && (
              <button
                type="button"
                onClick={onEdit}
                aria-label={`Edit ${deal.title}`}
                className="grid h-6 w-6 place-items-center rounded-md text-muted transition-colors hover:text-text"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={onDelete}
                aria-label={`Delete ${deal.title}`}
                className="grid h-6 w-6 place-items-center rounded-md text-muted transition-colors hover:text-bad"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="mt-1.5 flex items-center gap-1 text-[11.5px] text-muted">
        <Building2 className="h-3.5 w-3.5 flex-none" />
        <span className="truncate">
          {deal.contact.name}
          {deal.contact.company ? ` · ${deal.contact.company}` : ""}
        </span>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="tnum text-[13px] font-bold">
          {formatCurrency(deal.value)}
        </span>
        <Avatar name={deal.owner.name} size={24} />
      </div>
    </div>
  );
}
