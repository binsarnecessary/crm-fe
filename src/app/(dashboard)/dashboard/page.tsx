"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  DollarSign,
  TrendingUp,
  Trophy,
  UserPlus,
  Activity,
} from "lucide-react";
import {
  fetchAuditLogs,
  fetchPipeline,
  fetchRevenue,
  fetchSummary,
  fetchWinLoss,
} from "@/lib/services";
import { GlassCard, CardHead } from "@/components/GlassCard";
import { KpiCard } from "@/components/KpiCard";
import { RevenueChart } from "@/components/Charts/RevenueChart";
import { WinLossDonut } from "@/components/Charts/WinLossDonut";
import { PipelineBars } from "@/components/Charts/PipelineBars";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/EmptyState";
import { Avatar } from "@/components/Avatar";
import { cn } from "@/lib/cn";
import { formatCurrency, formatNumber, timeAgo } from "@/lib/format";
import type { RevenueRange } from "@/types";

const RANGES: { key: RevenueRange; label: string }[] = [
  { key: "12m", label: "12M" },
  { key: "6m", label: "6M" },
  { key: "30d", label: "30D" },
];

function KpiSkeleton() {
  return (
    <GlassCard>
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-3 h-7 w-28" />
      <Skeleton className="mt-2 h-3 w-20" />
      <Skeleton className="mt-3 h-8 w-full" />
    </GlassCard>
  );
}

export default function DashboardPage() {
  const [range, setRange] = useState<RevenueRange>("12m");

  const summaryQ = useQuery({ queryKey: ["summary"], queryFn: fetchSummary });
  const revenueQ = useQuery({
    queryKey: ["revenue", range],
    queryFn: () => fetchRevenue(range),
  });
  const winlossQ = useQuery({ queryKey: ["winloss"], queryFn: fetchWinLoss });
  const pipelineQ = useQuery({ queryKey: ["pipeline"], queryFn: fetchPipeline });
  const auditQ = useQuery({
    queryKey: ["audit", "dashboard"],
    queryFn: () => fetchAuditLogs({ page: 1, limit: 6 }),
    retry: false,
  });

  const s = summaryQ.data;

  return (
    <>
      {/* KPI ROW */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryQ.isLoading || !s ? (
          Array.from({ length: 4 }).map((_, i) => <KpiSkeleton key={i} />)
        ) : (
          <>
            <KpiCard
              label="Revenue (MTD)"
              value={formatCurrency(s.revenueMtd)}
              delta={s.revenueDeltaPct}
              deltaLabel="vs last month"
              icon={<DollarSign />}
              spark={[28, 24, 26, 18, 20, 12, 14, 6, 8]}
              sparkStroke="var(--primary)"
            />
            <KpiCard
              label="Active deals"
              value={formatNumber(s.activeDeals)}
              icon={<TrendingUp />}
              spark={[20, 22, 16, 18, 10, 14, 8, 10, 5]}
              sparkStroke="var(--accent)"
            />
            <KpiCard
              label="Win rate"
              value={`${s.winRate.toFixed(1)}%`}
              icon={<Trophy />}
              spark={[24, 20, 22, 16, 18, 12, 13, 9, 10]}
              sparkStroke="var(--good)"
            />
            <KpiCard
              label="New contacts"
              value={formatNumber(s.newContacts)}
              delta={s.contactsDeltaPct}
              deltaLabel="vs last month"
              icon={<UserPlus />}
              spark={[8, 10, 9, 14, 12, 16, 15, 20, 22]}
              sparkStroke={s.contactsDeltaPct >= 0 ? "var(--good)" : "var(--bad)"}
            />
          </>
        )}
      </section>

      {/* CHARTS ROW */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]">
        <GlassCard>
          <CardHead
            title="Revenue vs Target"
            sub="Actual revenue against monthly targets"
            action={
              <div className="glass-2 flex gap-0.5 rounded-control p-0.5">
                {RANGES.map((r) => (
                  <button
                    key={r.key}
                    onClick={() => setRange(r.key)}
                    className={cn(
                      "rounded-[10px] px-2.5 py-1 text-[11px] font-bold transition-colors",
                      range === r.key
                        ? "bg-primary text-primary-fg"
                        : "text-muted hover:text-text"
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            }
          />
          {revenueQ.isLoading ? (
            <Skeleton className="h-[220px] w-full rounded-control" />
          ) : revenueQ.data && revenueQ.data.points.length > 0 ? (
            <>
              <RevenueChart points={revenueQ.data.points} />
              <div className="mt-2.5 flex flex-wrap gap-3.5 text-[11.5px] text-muted">
                <span className="flex items-center gap-1.5">
                  <i className="h-2.5 w-2.5 rounded-[3px] bg-primary" /> Actual
                </span>
                <span className="flex items-center gap-1.5">
                  <i className="h-2.5 w-2.5 rounded-[3px] bg-muted" /> Target
                </span>
              </div>
            </>
          ) : (
            <EmptyState title="No revenue data" message="Data will appear once deals are recorded." />
          )}
        </GlassCard>

        <GlassCard>
          <CardHead title="Win / Loss" sub="This quarter" />
          {winlossQ.isLoading ? (
            <Skeleton className="mx-auto h-[180px] w-[180px] rounded-full" />
          ) : winlossQ.data ? (
            <WinLossDonut data={winlossQ.data} />
          ) : (
            <EmptyState title="No deal outcomes yet" />
          )}
        </GlassCard>
      </section>

      {/* PIPELINE + ACTIVITY */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[3fr_2fr]">
        <GlassCard>
          <CardHead title="Pipeline by stage" sub="Deal value per stage" />
          {pipelineQ.isLoading ? (
            <Skeleton className="h-[210px] w-full rounded-control" />
          ) : pipelineQ.data && pipelineQ.data.stages.length > 0 ? (
            <PipelineBars stages={pipelineQ.data.stages} />
          ) : (
            <EmptyState title="Pipeline is empty" message="Add deals to see stage breakdown." />
          )}
        </GlassCard>

        <GlassCard>
          <CardHead title="Recent activity" sub="Audit log" />
          {auditQ.isLoading ? (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 rounded-control" />
                  <div className="flex-1">
                    <Skeleton className="h-3.5 w-3/4" />
                    <Skeleton className="mt-1.5 h-2.5 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : auditQ.data && auditQ.data.data.length > 0 ? (
            <div className="flex flex-col">
              {auditQ.data.data.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 border-b border-[var(--grid-line)] py-2.5 last:border-none"
                >
                  <Avatar name={log.user.name} size={30} className="rounded-control" />
                  <div className="min-w-0">
                    <div className="text-[12.5px] leading-snug">
                      <b className="font-bold">{log.user.name}</b>{" "}
                      {log.action.toLowerCase().replace(/_/g, " ")}{" "}
                      <b className="font-bold">{log.entity}</b>
                      {log.entityId ? ` #${log.entityId}` : ""}
                    </div>
                    <div className="text-[11px] text-muted">
                      {timeAgo(log.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No recent activity"
              message="Actions across the workspace will show up here."
              icon={<Activity />}
            />
          )}
        </GlassCard>
      </section>
    </>
  );
}
