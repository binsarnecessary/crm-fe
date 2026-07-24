"use client";

import { useState } from "react";
import { FileSpreadsheet, FileDown } from "lucide-react";
import { GlassCard, CardHead } from "@/components/GlassCard";
import { Button } from "@/components/ui/Button";
import { PermissionGuard } from "@/components/PermissionGuard";
import { useToast } from "@/context/ToastContext";
import { exportContactsPdf, exportContactsXlsx } from "@/lib/services";
import { getErrorMessage } from "@/lib/api";

export default function ReportsPage() {
  const { toast } = useToast();
  const [busy, setBusy] = useState<"xlsx" | "pdf" | null>(null);

  const run = async (kind: "xlsx" | "pdf") => {
    setBusy(kind);
    try {
      if (kind === "xlsx") await exportContactsXlsx({});
      else await exportContactsPdf({});
      toast(`Report exported as ${kind.toUpperCase()}.`);
    } catch (err) {
      toast(getErrorMessage(err), "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <PermissionGuard perm="reports:read">
      <GlassCard>
        <CardHead
          title="Contacts report"
          sub="Export the full contacts dataset for offline analysis."
        />
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" loading={busy === "xlsx"} onClick={() => run("xlsx")}>
            <FileSpreadsheet /> Export Excel (.xlsx)
          </Button>
          <Button loading={busy === "pdf"} onClick={() => run("pdf")}>
            <FileDown /> Export PDF
          </Button>
        </div>
        <p className="mt-4 text-[12.5px] text-muted">
          Exports honor the same filters and search applied on the Contacts page.
          Files are streamed directly from the reporting service.
        </p>
      </GlassCard>
    </PermissionGuard>
  );
}
