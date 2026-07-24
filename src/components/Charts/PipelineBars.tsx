"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PipelineStage } from "@/types";
import { formatCurrency, stageLabel } from "@/lib/format";

const stageColor: Record<string, string> = {
  LEAD: "var(--primary)",
  QUALIFIED: "var(--primary)",
  PROPOSAL: "var(--accent)",
  NEGOTIATION: "var(--accent)",
  WON: "var(--good)",
  LOST: "var(--bad)",
};

export function PipelineBars({ stages }: { stages: PipelineStage[] }) {
  const data = stages.map((s) => ({
    stage: stageLabel(s.stage),
    raw: s.stage,
    value: s.value,
    count: s.count,
  }));

  return (
    <ResponsiveContainer width="100%" height={210}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="var(--grid-line)" vertical={false} />
        <XAxis
          dataKey="stage"
          tick={{ fill: "var(--muted)", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: "var(--muted)", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={54}
          tickFormatter={(v: number) => `Rp${Math.round(v / 1000)}k`}
        />
        <Tooltip
          cursor={{ fill: "var(--surface-2)" }}
          contentStyle={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            backdropFilter: "blur(18px)",
            boxShadow: "var(--shadow)",
            color: "var(--text)",
            fontSize: 12,
          }}
          formatter={(value: number, _name, item) => [
            `${formatCurrency(value)} · ${item?.payload?.count ?? 0} deals`,
            "Pipeline",
          ]}
        />
        <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={54}>
          {data.map((d) => (
            <Cell key={d.raw} fill={stageColor[d.raw] ?? "var(--primary)"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
