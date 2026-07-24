"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  FileText,
  ShieldCheck,
  Clock,
  Settings,
  UsersRound,
  Boxes,
  Receipt,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useT } from "@/hooks/useT";
import { Avatar } from "./Avatar";
import { cn } from "@/lib/cn";
import type { Permission } from "@/types";

interface NavItem {
  /** Translation key resolved via `t()` at render time. */
  labelKey: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  perm?: Permission;
}

const mainNav: NavItem[] = [
  { labelKey: "nav.dashboard", href: "/dashboard", icon: LayoutDashboard },
  { labelKey: "nav.contacts", href: "/contacts", icon: Users, perm: "contacts:read" },
  { labelKey: "nav.deals", href: "/deals", icon: TrendingUp, perm: "deals:read" },
  { labelKey: "nav.reports", href: "/reports", icon: FileText, perm: "reports:read" },
];

const moduleNav: NavItem[] = [
  { labelKey: "nav.hr", href: "/hr", icon: UsersRound, perm: "hr:read" },
  { labelKey: "nav.inventory", href: "/inventory", icon: Boxes, perm: "inventory:read" },
  { labelKey: "nav.finance", href: "/finance", icon: Receipt, perm: "finance:read" },
];

const adminNav: NavItem[] = [
  {
    labelKey: "nav.roles",
    href: "/roles",
    icon: ShieldCheck,
    perm: "users:read",
  },
  { labelKey: "nav.audit", href: "/audit", icon: Clock, perm: "audit:read" },
  { labelKey: "nav.settings", href: "/settings", icon: Settings },
];

function NavLink({
  item,
  active,
  label,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  label: string;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-2.5 rounded-control border border-transparent px-2.5 py-2.5 text-[13px] font-semibold transition-all",
        active
          ? "bg-primary text-primary-fg shadow-glass"
          : "text-muted hover:bg-surface-2 hover:text-text"
      )}
      aria-current={active ? "page" : undefined}
    >
      <Icon className="h-[17px] w-[17px] flex-none" />
      {label}
    </Link>
  );
}

export function Sidebar({
  mobileOpen,
  onClose,
}: {
  mobileOpen?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const { user, hasPermission } = useAuth();
  const t = useT();

  const canSee = (item: NavItem) => !item.perm || hasPermission(item.perm);
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const moduleVisible = moduleNav.filter(canSee);
  const adminVisible = adminNav.filter(canSee);

  const inner = (
    <>
      <div className="mb-3.5 flex items-center justify-between px-1.5">
        <div className="flex items-center gap-2.5 text-base font-extrabold tracking-[-0.02em]">
          <span className="grid h-[26px] w-[26px] place-items-center rounded-control bg-primary text-primary-fg">
            N
          </span>
          Nova CRM
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-control text-muted lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="px-2 pb-1 pt-2.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted">
        {t("nav.groupMain")}
      </div>
      {mainNav.filter(canSee).map((item) => (
        <NavLink
          key={item.href}
          item={item}
          label={t(item.labelKey)}
          active={isActive(item.href)}
          onNavigate={onClose}
        />
      ))}

      {moduleVisible.length > 0 && (
        <>
          <div className="px-2 pb-1 pt-3 text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted">
            {t("nav.groupModules")}
          </div>
          {moduleVisible.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              label={t(item.labelKey)}
              active={isActive(item.href)}
              onNavigate={onClose}
            />
          ))}
        </>
      )}

      {adminVisible.length > 0 && (
        <>
          <div className="px-2 pb-1 pt-3 text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted">
            {t("nav.groupAdmin")}
          </div>
          {adminVisible.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              label={t(item.labelKey)}
              active={isActive(item.href)}
              onNavigate={onClose}
            />
          ))}
        </>
      )}

      {user && (
        <div className="glass-2 mt-auto flex items-center gap-2.5 rounded-card p-2.5">
          <Avatar name={user.name} size={32} />
          <div className="min-w-0">
            <div className="truncate text-[12.5px] font-bold leading-tight">
              {user.name}
            </div>
            <div className="text-[10.5px] capitalize text-muted">
              {user.role.toLowerCase()}
            </div>
          </div>
        </div>
      )}
    </>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="glass sticky top-0 hidden h-screen w-[232px] flex-col gap-1.5 p-3.5 lg:flex">
        {inner}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden
          />
          <aside className="glass absolute left-0 top-0 flex h-full w-[248px] flex-col gap-1.5 p-3.5 animate-fade-in">
            {inner}
          </aside>
        </div>
      )}
    </>
  );
}
