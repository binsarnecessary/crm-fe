"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { GlassCard, CardHead } from "@/components/GlassCard";
import { Avatar } from "@/components/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/EmptyState";
import { PermissionGuard } from "@/components/PermissionGuard";
import { fetchAuditLogs } from "@/lib/services";
import { timeAgo } from "@/lib/format";

const PAGE_SIZE = 12;

export default function AuditPage() {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["audit", page],
    queryFn: () => fetchAuditLogs({ page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const meta = data?.meta;
  const totalPages = meta?.totalPages ?? 1;

  return (
    <PermissionGuard perm="audit:read">
      <GlassCard>
        <CardHead
          title="Audit log"
          sub={meta ? `${meta.total.toLocaleString()} events` : "Loading…"}
        />

        {isLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-control" />
                <Skeleton className="h-4 flex-1" />
              </div>
            ))}
          </div>
        ) : data && data.data.length > 0 ? (
          <div className="flex flex-col">
            {data.data.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-3 border-b border-[var(--grid-line)] py-3 last:border-none"
              >
                <Avatar name={log.user.name} size={32} className="rounded-control" />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px]">
                    <b className="font-bold">{log.user.name}</b>{" "}
                    <span className="text-muted">
                      {log.action.toLowerCase().replace(/_/g, " ")}
                    </span>{" "}
                    <b className="font-bold">{log.entity}</b>
                    {log.entityId ? (
                      <span className="text-muted"> #{log.entityId}</span>
                    ) : null}
                  </div>
                </div>
                <div className="whitespace-nowrap text-[11.5px] text-muted">
                  {timeAgo(log.createdAt)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="No audit events" message="System activity will be recorded here." />
        )}

        {meta && meta.total > 0 && (
          <div className="mt-3.5 flex items-center justify-between text-xs text-muted">
            <span>
              Page {meta.page} of {totalPages}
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
        )}
      </GlassCard>
    </PermissionGuard>
  );
}
