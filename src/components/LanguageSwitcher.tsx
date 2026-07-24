"use client";

import { useLocale, type Locale } from "@/context/LocaleContext";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/cn";

const OPTIONS: { value: Locale; labelKey: string }[] = [
  { value: "id", labelKey: "language.idShort" },
  { value: "en", labelKey: "language.enShort" },
];

/**
 * Compact ID / EN segmented control. Used in the Topbar and Settings.
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale } = useLocale();
  const t = useT();

  return (
    <div
      role="group"
      aria-label={t("language.label")}
      className={cn(
        "glass flex items-center gap-0.5 rounded-control p-0.5",
        className
      )}
    >
      {OPTIONS.map((opt) => {
        const active = locale === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setLocale(opt.value)}
            aria-pressed={active}
            className={cn(
              "rounded-[8px] px-2 py-1 text-[11px] font-bold transition-all",
              active
                ? "bg-primary text-primary-fg shadow-glass"
                : "text-muted hover:text-text"
            )}
          >
            {t(opt.labelKey)}
          </button>
        );
      })}
    </div>
  );
}
