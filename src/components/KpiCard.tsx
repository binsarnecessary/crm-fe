import { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { GlassCard } from "./GlassCard";
import { Sparkline } from "./Charts/Sparkline";
import { cn } from "@/lib/cn";

interface KpiCardProps {
  label: string;
  value: string;
  delta?: number;
  deltaLabel?: string;
  icon: ReactNode;
  spark: number[];
  sparkStroke?: string;
}

export function KpiCard({
  label,
  value,
  delta,
  deltaLabel,
  icon,
  spark,
  sparkStroke,
}: KpiCardProps) {
  const up = (delta ?? 0) >= 0;

  return (
    <GlassCard>
      <div className="flex items-center justify-between text-xs font-semibold text-muted">
        <span>{label}</span>
        <span className="grid h-[30px] w-[30px] place-items-center rounded-control bg-surface-2 text-primary [&_svg]:h-4 [&_svg]:w-4">
          {icon}
        </span>
      </div>
      <div className="mt-2.5 text-[27px] font-bold tracking-[-0.02em] tnum">
        {value}
      </div>
      {delta !== undefined && (
        <div
          className={cn(
            "mt-0.5 flex items-center gap-1 text-xs font-bold",
            up ? "text-good" : "text-bad"
          )}
        >
          {up ? (
            <ArrowUpRight className="h-3.5 w-3.5" />
          ) : (
            <ArrowDownRight className="h-3.5 w-3.5" />
          )}
          {Math.abs(delta).toFixed(1)}%
          {deltaLabel && (
            <span className="font-medium text-muted">{deltaLabel}</span>
          )}
        </div>
      )}
      <Sparkline points={spark} stroke={sparkStroke} />
    </GlassCard>
  );
}
