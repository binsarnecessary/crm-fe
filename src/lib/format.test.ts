import { describe, it, expect } from "vitest";
import {
  formatCurrency,
  formatDate,
  employeeStatusTone,
  invoiceStatusTone,
} from "@/lib/format";

describe("formatCurrency", () => {
  it("formats whole Rupiah amounts with dot thousands separators", () => {
    expect(formatCurrency(1000)).toBe("Rp1.000");
    expect(formatCurrency(284500)).toBe("Rp284.500");
  });

  it("rounds to whole rupiah", () => {
    expect(formatCurrency(1234.56)).toBe("Rp1.235");
  });

  it("treats null/undefined-ish input as zero", () => {
    expect(formatCurrency(0)).toBe("Rp0");
    expect(formatCurrency(undefined as unknown as number)).toBe("Rp0");
  });
});

describe("formatDate", () => {
  it("formats an ISO date as a short US date", () => {
    // Local-time (no trailing "Z") so the result is TZ-independent.
    expect(formatDate("2026-03-05T12:00:00")).toBe("Mar 5, 2026");
  });

  it("returns empty string for an invalid date", () => {
    expect(formatDate("not-a-date")).toBe("");
  });
});

describe("employeeStatusTone", () => {
  it("maps each employee status to its tone", () => {
    expect(employeeStatusTone("ACTIVE")).toBe("good");
    expect(employeeStatusTone("ON_LEAVE")).toBe("warn");
    expect(employeeStatusTone("TERMINATED")).toBe("bad");
  });
});

describe("invoiceStatusTone", () => {
  it("maps each invoice status to its tone", () => {
    expect(invoiceStatusTone("DRAFT")).toBe("neutral");
    expect(invoiceStatusTone("SENT")).toBe("warn");
    expect(invoiceStatusTone("PAID")).toBe("good");
    expect(invoiceStatusTone("OVERDUE")).toBe("bad");
  });
});
