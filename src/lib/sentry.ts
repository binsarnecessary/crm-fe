import * as Sentry from "@sentry/nextjs";

/**
 * Initialize Sentry on the client — but ONLY when a DSN is configured.
 *
 * With no `NEXT_PUBLIC_SENTRY_DSN` this is a complete no-op: nothing is sent,
 * no network calls are made, and the build succeeds with Sentry effectively
 * disabled. Set the DSN in `.env.local` to turn it on.
 */
let initialized = false;

export function initSentry(): void {
  if (initialized) return;
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;
  initialized = true;
  Sentry.init({
    dsn,
    tracesSampleRate: 0.1,
    // Keep the client bundle quiet in dev unless explicitly debugging.
    enabled: process.env.NODE_ENV === "production",
  });
}
