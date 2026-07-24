"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RevenuePoint } from "@/types";
import { formatCurrency } from "@/lib/format";

export function RevenueChart({ points }: { points: RevenuePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart
        data={points}
        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
      >
        <defs>
          <linearGradient id="revActual" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="var(--grid-line)" vertical={false} />
        <XAxis
          dataKey="label"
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
          contentStyle={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            backdropFilter: "blur(18px)",
            boxShadow: "var(--shadow)",
            color: "var(--text)",
            fontSize: 12,
          }}
          formatter={(value: number, name) => [
            formatCurrency(value),
            name === "actual" ? "Actual" : "Target",
          ]}
        />
        <Area
          type="monotone"
          dataKey="target"
          stroke="var(--muted)"
          strokeDasharray="5 5"
          strokeWidth={2}
          fill="none"
          dot={false}
        />
        <Area
          type="monotone"
          dataKey="actual"
          stroke="var(--primary)"
          strokeWidth={3}
          fill="url(#revActual)"
          dot={false}
          activeDot={{ r: 5, fill: "var(--primary)" }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
