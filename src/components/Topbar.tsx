"use client";

import { useState } from "react";
import { Menu, Moon, Sun, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Avatar } from "./Avatar";
import { NotificationsDropdown } from "./NotificationsDropdown";
import { GlobalSearch } from "./GlobalSearch";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { useTheme } from "@/context/ThemeContext";
import { useT } from "@/hooks/useT";

interface TopbarProps {
  title: string;
  crumb?: string;
  onOpenMenu?: () => void;
}

export function Topbar({ title, crumb, onOpenMenu }: TopbarProps) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const t = useT();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="glass sticky top-0 z-20 flex items-center gap-3.5 px-4 py-3.5 sm:px-5">
      <button
        onClick={onOpenMenu}
        className="grid h-9 w-9 place-items-center rounded-control text-text lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0">
        <h1 className="text-lg font-bold leading-tight">{title}</h1>
        {crumb && <div className="text-[11.5px] text-muted">{crumb}</div>}
      </div>

      <GlobalSearch />

      <div className="ml-auto flex items-center gap-2.5">
        <LanguageSwitcher className="hidden sm:flex" />

        <button
          onClick={toggle}
          className="glass grid h-[38px] w-[38px] place-items-center rounded-control text-text"
          aria-label={t("topbar.toggleTheme")}
        >
          {theme === "dark" ? (
            <Sun className="h-[18px] w-[18px]" />
          ) : (
            <Moon className="h-[18px] w-[18px]" />
          )}
        </button>

        <NotificationsDropdown />

        {/* User menu */}
        {user && (
          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={t("topbar.account")}
            >
              <Avatar name={user.name} size={38} />
            </button>
            {menuOpen && (
              <div className="glass-card absolute right-0 top-[46px] z-30 w-[220px] p-2 animate-fade-in">
                <div className="px-2 py-1.5">
                  <div className="text-[13px] font-bold">{user.name}</div>
                  <div className="text-[11px] text-muted">{user.email}</div>
                </div>
                <button
                  onClick={logout}
                  className="flex w-full items-center gap-2 rounded-control px-2 py-2 text-[13px] font-semibold text-bad hover:bg-surface-2"
                >
                  <LogOut className="h-4 w-4" /> {t("common.signOut")}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
