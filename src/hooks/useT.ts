"use client";

import { useLocale } from "@/context/LocaleContext";

/**
 * Convenience hook that returns just the `t(key, vars?)` translator.
 * Usage: `const t = useT(); t("nav.dashboard")`.
 */
export function useT() {
  return useLocale().t;
}
