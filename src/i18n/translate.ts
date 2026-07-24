/**
 * Tiny dictionary lookup with `{var}` interpolation.
 *
 * Keys are dot-notation paths into the JSON dictionary (e.g. "nav.dashboard").
 * A missing key returns the key itself so untranslated strings are obvious in
 * the UI rather than rendering blank.
 *
 * Pattern to extend the app's i18n: add the same key to BOTH `en.json` and
 * `id.json`, then render it with `const t = useT(); t("your.key")`. Pass a
 * second arg to interpolate: `t("auth.forgot.successBody", { email })`.
 */
export type Dict = Record<string, unknown>;

export function translate(
  dict: Dict,
  key: string,
  vars?: Record<string, string | number>
): string {
  const parts = key.split(".");
  let cur: unknown = dict;
  for (const part of parts) {
    if (
      cur !== null &&
      typeof cur === "object" &&
      part in (cur as Record<string, unknown>)
    ) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  if (typeof cur !== "string") return key;
  if (!vars) return cur;
  return cur.replace(/\{(\w+)\}/g, (_match, name: string) =>
    name in vars ? String(vars[name]) : `{${name}}`
  );
}
