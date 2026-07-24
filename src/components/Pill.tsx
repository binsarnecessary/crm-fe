import { cn } from "@/lib/cn";
import { stageBucket, stageLabel } from "@/lib/format";
import type { DealStage, StageBucket } from "@/types";

/** Coarse visual tone for any status pill. */
export type PillTone = "good" | "warn" | "bad" | "neutral";

const toneStyles: Record<PillTone, string> = {
  good: "bg-[var(--good-bg)] text-good",
  warn: "bg-[var(--warn-bg)] text-warn",
  bad: "bg-[var(--bad-bg)] text-bad",
  neutral: "bg-surface-2 text-muted",
};

const bucketToTone: Record<StageBucket, PillTone> = {
  won: "good",
  open: "warn",
  lost: "bad",
};

interface PillProps {
  /** Deal-stage mode (backwards compatible): renders stage label + bucket color. */
  stage?: DealStage;
  /** Generic mode: explicit tone + label for any status. */
  tone?: PillTone;
  label?: string;
}

export function Pill({ stage, tone, label }: PillProps) {
  const resolvedTone: PillTone = stage ? bucketToTone[stageBucket(stage)] : tone ?? "neutral";
  const text = stage ? stageLabel(stage) : label ?? "";
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-[11px] font-extrabold",
        toneStyles[resolvedTone]
      )}
    >
      {text}
    </span>
  );
}
