"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { AnalyticsWinLoss } from "@/types";

export function WinLossDonut({ data }: { data: AnalyticsWinLoss }) {
  // Win rate = closed-won ÷ all closed deals (won + lost), matching the KPI card.
  // Open deals are shown as a slice but excluded from the rate.
  const closed = data.won + data.lost;
  const winRate = closed > 0 ? Math.round((data.won / closed) * 100) : 0;

  const slices = [
    { name: "Won", value: data.won, color: "var(--good)" },
    { name: "Open", value: data.open, color: "var(--warn)" },
    { name: "Lost", value: data.lost, color: "var(--bad)" },
  ];

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={180}>
        <PieChart>
          <Pie
            data={slices}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={2}
            stroke="none"
            startAngle={90}
            endAngle={-270}
          >
            {slices.map((s) => (
              <Cell key={s.name} fill={s.color} />
            ))}
          </Pie>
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
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-extrabold tnum">{winRate}%</span>
        <span className="text-xs text-muted">win rate</span>
      </div>
      <div className="mt-2.5 flex flex-wrap justify-center gap-3.5 text-[11.5px] text-muted">
        {slices.map((s) => (
          <span key={s.name} className="flex items-center gap-1.5">
            <i
              className="inline-block h-2.5 w-2.5 rounded-[3px]"
              style={{ background: s.color }}
            />
            {s.name} {s.value}
          </span>
        ))}
      </div>
    </div>
  );
}
