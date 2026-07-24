import { ReactNode } from "react";
import { GlassCard } from "./GlassCard";
import { Skeleton } from "./ui/Skeleton";

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: ReactNode;
  loading?: boolean;
}

/** Compact KPI tile used by the module summary rows (no sparkline). */
export function StatCard({ label, value, hint, icon, loading }: StatCardProps) {
  return (
    <GlassCard>
      <div className="flex items-center justify-between text-xs font-semibold text-muted">
        <span>{label}</span>
        <span className="grid h-[30px] w-[30px] place-items-center rounded-control bg-surface-2 text-primary [&_svg]:h-4 [&_svg]:w-4">
          {icon}
        </span>
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-7 w-24" />
      ) : (
        <div className="mt-2.5 text-[27px] font-bold tracking-[-0.02em] tnum">
          {value}
        </div>
      )}
      {hint && !loading && (
        <div className="mt-0.5 text-xs font-medium text-muted">{hint}</div>
      )}
    </GlassCard>
  );
}
