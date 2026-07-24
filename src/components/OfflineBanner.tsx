"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";
import { getOfflineMode, subscribeOffline } from "@/lib/services";

/**
 * Subtle glass banner shown whenever the app has fallen back to demo data
 * because the backend is unreachable.
 */
export function OfflineBanner() {
  const offline = useSyncExternalStore(
    subscribeOffline,
    getOfflineMode,
    () => false
  );

  if (!offline) return null;

  return (
    <div
      role="status"
      className="glass-2 mx-4 mt-4 flex items-center gap-2.5 rounded-control border border-[var(--warn)]/40 px-3.5 py-2.5 text-[12.5px] font-semibold text-warn sm:mx-5"
    >
      <WifiOff className="h-4 w-4 flex-none" />
      <span>Mode demo — backend tidak terhubung, menampilkan data contoh.</span>
    </div>
  );
}
