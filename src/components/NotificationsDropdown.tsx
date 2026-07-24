"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/services";
import { timeAgo } from "@/lib/format";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/cn";

/**
 * Bell button + glass popover of live notifications.
 *
 * Polls every 30s (react-query `refetchInterval`) for near-live updates.
 * Marking an item (or all) read invalidates the query so the badge/list
 * refresh. Closes on outside-click and ESC.
 */
export function NotificationsDropdown() {
  const t = useT();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const { data: notifs, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: fetchNotifications,
    refetchInterval: 30_000,
    retry: false,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["notifications"] });

  const readOne = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: invalidate,
  });

  const readAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: invalidate,
  });

  const unread = notifs?.unread ?? 0;
  const items = notifs?.data ?? [];

  // Close on outside-click / ESC while open.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="glass relative grid h-[38px] w-[38px] place-items-center rounded-control text-text"
        aria-label={`${t("topbar.notifications")} (${unread})`}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 grid h-[15px] min-w-[15px] place-items-center rounded-full bg-bad px-[3px] text-[9px] font-extrabold text-white">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t("topbar.notifications")}
          className="glass-card absolute right-0 top-[46px] z-30 w-[330px] p-2 animate-fade-in"
        >
          <div className="flex items-center justify-between px-2 py-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wide text-muted">
              {t("topbar.notifications")}
            </span>
            {unread > 0 && (
              <button
                onClick={() => readAll.mutate()}
                disabled={readAll.isPending}
                className="flex items-center gap-1 rounded-control px-1.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-surface-2 disabled:opacity-60"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {t("topbar.markAllRead")}
              </button>
            )}
          </div>

          <div className="max-h-[360px] overflow-y-auto">
            {isLoading ? (
              <div className="px-2 py-6 text-center text-[12.5px] text-muted">
                {t("common.loading")}
              </div>
            ) : items.length > 0 ? (
              items.map((n) => (
                <button
                  key={n.id}
                  role="menuitem"
                  onClick={() => {
                    if (!n.read) readOne.mutate(n.id);
                  }}
                  className={cn(
                    "block w-full rounded-control px-2 py-2 text-left transition-colors hover:bg-surface-2",
                    !n.read && "bg-surface-2/50"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "h-1.5 w-1.5 flex-none rounded-full",
                        n.read ? "bg-transparent" : "bg-accent"
                      )}
                    />
                    <span className="text-[12.5px] font-semibold">{n.title}</span>
                  </div>
                  <div className="pl-3.5 text-[11px] text-muted">{n.body}</div>
                  <div className="pl-3.5 text-[10.5px] text-muted">
                    {timeAgo(n.createdAt)}
                  </div>
                </button>
              ))
            ) : (
              <div className="px-2 py-6 text-center text-[12.5px] text-muted">
                {t("topbar.allCaughtUp")}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
