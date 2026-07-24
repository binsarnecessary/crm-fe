interface SparklineProps {
  points: number[];
  stroke?: string;
  height?: number;
  width?: number;
}

/**
 * Tiny inline SVG sparkline — no chart library needed for KPI trends.
 */
export function Sparkline({
  points,
  stroke = "var(--primary)",
  height = 34,
  width = 120,
}: SparklineProps) {
  if (!points.length) return null;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  const step = width / (points.length - 1 || 1);

  const coords = points.map((p, i) => {
    const x = i * step;
    const y = height - ((p - min) / range) * (height - 4) - 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <svg
      className="mt-2 block h-[34px] w-full"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden
    >
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords.join(" ")}
      />
    </svg>
  );
}
