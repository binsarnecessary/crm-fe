"use client";

import { useEffect } from "react";
import { initSentry } from "@/lib/sentry";

/**
 * Runs the guarded Sentry init once on mount. Renders nothing.
 * No-op unless `NEXT_PUBLIC_SENTRY_DSN` is set.
 */
export function SentryInit() {
  useEffect(() => {
    initSentry();
  }, []);
  return null;
}
