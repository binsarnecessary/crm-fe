import { describe, it, expect } from "vitest";
import { translate, type Dict } from "@/i18n/translate";
import en from "@/i18n/en.json";
import id from "@/i18n/id.json";

/** Flatten a nested dictionary into the set of leaf dot-paths. */
function leafKeys(obj: Dict, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v !== null && typeof v === "object"
      ? leafKeys(v as Dict, `${prefix}${k}.`)
      : [`${prefix}${k}`]
  );
}

describe("translate", () => {
  it("resolves nested dot-notation keys", () => {
    expect(translate(en, "nav.dashboard")).toBe("Dashboard");
    expect(translate(id, "nav.dashboard")).toBe("Dasbor");
  });

  it("returns the key itself when the path is missing", () => {
    expect(translate(en, "does.not.exist")).toBe("does.not.exist");
  });

  it("returns the key when the resolved value is not a string", () => {
    expect(translate(en, "nav")).toBe("nav");
  });

  it("interpolates {vars}", () => {
    const out = translate(en, "auth.forgot.successBody", { email: "a@b.com" });
    expect(out).toContain("a@b.com");
    expect(out).not.toContain("{email}");
  });

  it("leaves unknown placeholders literal", () => {
    expect(translate({ greet: "Hi {name}" }, "greet", {})).toBe("Hi {name}");
  });

  it("keeps id and en dictionaries structurally in sync", () => {
    expect(new Set(leafKeys(en as Dict))).toEqual(new Set(leafKeys(id as Dict)));
  });
});
