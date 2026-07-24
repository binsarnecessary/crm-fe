import type {
  DealStage,
  EmployeeStatus,
  InvoiceStatus,
  StageBucket,
} from "@/types";
import type { PillTone } from "@/components/Pill";

const rupiah = new Intl.NumberFormat("id-ID");

/** Format a number as Indonesian Rupiah, e.g. 284500 -> "Rp284.500". */
export function formatCurrency(value: number): string {
  return "Rp" + rupiah.format(Math.round(value ?? 0));
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value ?? 0);
}

export function formatPct(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

/** Map a granular deal stage to the coarse won/open/lost bucket. */
export function stageBucket(stage: DealStage): StageBucket {
  if (stage === "WON") return "won";
  if (stage === "LOST") return "lost";
  return "open";
}

export function stageLabel(stage: DealStage): string {
  const map: Record<DealStage, string> = {
    LEAD: "Lead",
    QUALIFIED: "Qualified",
    PROPOSAL: "Proposal",
    NEGOTIATION: "Negotiation",
    WON: "Won",
    LOST: "Lost",
  };
  return map[stage] ?? stage;
}

/* -------- Employee status -------- */
export function employeeStatusLabel(status: EmployeeStatus): string {
  const map: Record<EmployeeStatus, string> = {
    ACTIVE: "Active",
    ON_LEAVE: "On leave",
    TERMINATED: "Terminated",
  };
  return map[status] ?? status;
}

export function employeeStatusTone(status: EmployeeStatus): PillTone {
  const map: Record<EmployeeStatus, PillTone> = {
    ACTIVE: "good",
    ON_LEAVE: "warn",
    TERMINATED: "bad",
  };
  return map[status] ?? "neutral";
}

/* -------- Invoice status -------- */
export function invoiceStatusLabel(status: InvoiceStatus): string {
  const map: Record<InvoiceStatus, string> = {
    DRAFT: "Draft",
    SENT: "Sent",
    PAID: "Paid",
    OVERDUE: "Overdue",
  };
  return map[status] ?? status;
}

export function invoiceStatusTone(status: InvoiceStatus): PillTone {
  const map: Record<InvoiceStatus, PillTone> = {
    DRAFT: "neutral",
    SENT: "warn",
    PAID: "good",
    OVERDUE: "bad",
  };
  return map[status] ?? "neutral";
}

/** Short date like "Mar 5, 2026". */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");
}

/** Deterministic accent color from a string (for avatars). */
export function colorFromString(input: string): string {
  const palette = [
    "#6d28d9",
    "#0ea5e9",
    "#059669",
    "#d97706",
    "#dc2626",
    "#7c3aed",
    "#2563eb",
    "#db2777",
  ];
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = input.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day}d ago`;
  const mo = Math.floor(day / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(mo / 12)}y ago`;
}
