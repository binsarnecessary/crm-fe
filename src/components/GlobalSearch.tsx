"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Users,
  TrendingUp,
  UsersRound,
  Boxes,
  Receipt,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { search } from "@/lib/services";
import { useDebounce } from "@/hooks/useDebounce";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/cn";
import type { SearchResults } from "@/types";

type Group = keyof SearchResults;

/** Per-group presentation: icon, translation key for the heading, target route. */
const GROUPS: {
  key: Group;
  labelKey: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "contacts", labelKey: "search.contacts", href: "/contacts", icon: Users },
  { key: "deals", labelKey: "search.deals", href: "/deals", icon: TrendingUp },
  { key: "employees", labelKey: "search.employees", href: "/hr", icon: UsersRound },
  { key: "products", labelKey: "search.products", href: "/inventory", icon: Boxes },
  { key: "invoices", labelKey: "search.invoices", href: "/finance", icon: Receipt },
  { key: "users", labelKey: "search.users", href: "/roles", icon: ShieldCheck },
];

interface FlatItem {
  href: string;
  primary: string;
  secondary: string;
  icon: React.ComponentType<{ className?: string }>;
}

/** Human-readable label for a result row in a given group. */
function itemLabels(group: Group, item: Record<string, unknown>): {
  primary: string;
  secondary: string;
} {
  switch (group) {
    case "contacts":
      return { primary: String(item.name), secondary: String(item.company ?? "") };
    case "deals":
      return { primary: String(item.title), secondary: String(item.stage ?? "") };
    case "employees":
      return { primary: String(item.name), secondary: String(item.position ?? "") };
    case "products":
      return { primary: String(item.name), secondary: String(item.sku ?? "") };
    case "invoices":
      return { primary: String(item.number), secondary: String(item.clientName ?? "") };
    case "users":
      return { primary: String(item.name), secondary: String(item.email ?? "") };
    default:
      return { primary: "", secondary: "" };
  }
}

export function GlobalSearch() {
  const t = useT();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const debounced = useDebounce(query.trim(), 300);
  const enabled = debounced.length >= 2;

  const { data, isFetching } = useQuery({
    queryKey: ["search", debounced],
    queryFn: () => search(debounced),
    enabled,
    retry: false,
    staleTime: 15_000,
  });

  // Flatten grouped results into a single ordered list for keyboard nav.
  const flat = useMemo<FlatItem[]>(() => {
    if (!data) return [];
    const out: FlatItem[] = [];
    for (const g of GROUPS) {
      const rows = data[g.key] as unknown as Record<string, unknown>[];
      for (const row of rows) {
        const { primary, secondary } = itemLabels(g.key, row);
        out.push({ href: g.href, primary, secondary, icon: g.icon });
      }
    }
    return out;
  }, [data]);

  const hasResults = flat.length > 0;

  useEffect(() => {
    setActive(0);
  }, [debounced, data]);

  // Close on outside-click.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      (e.target as HTMLElement).blur();
      return;
    }
    if (!open || !hasResults) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % flat.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + flat.length) % flat.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = flat[active];
      if (item) go(item.href);
    }
  };

  const showPanel = open && enabled;
  let flatIndex = -1; // running index to align rendered rows with `flat`

  return (
    <div
      ref={rootRef}
      className="relative ml-2 hidden max-w-[340px] flex-1 md:block"
    >
      <div className="glass-2 flex items-center gap-2 rounded-control px-3 py-2">
        <Search className="h-4 w-4 flex-none text-muted" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="w-full border-none bg-transparent text-[13px] text-text outline-none placeholder:text-muted"
          placeholder={t("topbar.searchPlaceholder")}
          aria-label={t("common.search")}
          role="combobox"
          aria-expanded={showPanel}
          aria-controls="global-search-results"
        />
        {isFetching && (
          <Loader2 className="h-3.5 w-3.5 flex-none animate-spin text-muted" />
        )}
      </div>

      {showPanel && (
        <div
          id="global-search-results"
          role="listbox"
          className="glass-card absolute left-0 right-0 top-[46px] z-30 max-h-[420px] overflow-y-auto p-2 animate-fade-in"
        >
          {!hasResults ? (
            <div className="px-2 py-6 text-center">
              <div className="text-[12.5px] font-semibold">
                {isFetching ? t("topbar.searching") : t("topbar.noResults")}
              </div>
              {!isFetching && (
                <div className="mt-1 text-[11px] text-muted">
                  {t("topbar.noResultsHint")}
                </div>
              )}
            </div>
          ) : (
            GROUPS.map((g) => {
              const rows = (data?.[g.key] ?? []) as unknown as Record<
                string,
                unknown
              >[];
              if (rows.length === 0) return null;
              const Icon = g.icon;
              return (
                <div key={g.key} className="mb-1">
                  <div className="flex items-center gap-1.5 px-2 py-1.5 text-[10.5px] font-bold uppercase tracking-wide text-muted">
                    <Icon className="h-3 w-3" />
                    {t(g.labelKey)}
                  </div>
                  {rows.map((row, idx) => {
                    const { primary, secondary } = itemLabels(g.key, row);
                    flatIndex += 1;
                    const isActive = flatIndex === active;
                    return (
                      <button
                        key={`${g.key}-${idx}`}
                        role="option"
                        aria-selected={isActive}
                        onClick={() => go(g.href)}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-control px-2 py-2 text-left transition-colors",
                          isActive ? "bg-surface-2" : "hover:bg-surface-2"
                        )}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-semibold">
                            {primary}
                          </span>
                          {secondary && (
                            <span className="block truncate text-[11px] text-muted">
                              {secondary}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
