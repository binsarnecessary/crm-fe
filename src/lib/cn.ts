/** Tiny className joiner — avoids pulling in clsx for this scope. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
