"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useT } from "@/hooks/useT";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { OfflineBanner } from "@/components/OfflineBanner";

/** Route prefix → i18n page key. Titles/crumbs are resolved via `t()`. */
const ROUTE_KEYS: Record<string, string> = {
  "/dashboard": "dashboard",
  "/contacts": "contacts",
  "/deals": "deals",
  "/reports": "reports",
  "/hr": "hr",
  "/inventory": "inventory",
  "/finance": "finance",
  "/roles": "roles",
  "/audit": "audit",
  "/settings": "settings",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const t = useT();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  const routeKey =
    ROUTE_KEYS[pathname] ??
    Object.entries(ROUTE_KEYS).find(([k]) => pathname.startsWith(k))?.[1] ??
    "fallback";

  return (
    <div className="flex min-h-screen">
      <Sidebar mobileOpen={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={t(`page.${routeKey}.title`)}
          crumb={t(`page.${routeKey}.crumb`)}
          onOpenMenu={() => setMenuOpen(true)}
        />
        <OfflineBanner />
        <div className="flex flex-1 flex-col gap-5 p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
}
