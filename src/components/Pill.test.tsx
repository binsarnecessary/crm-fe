import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Pill } from "@/components/Pill";

describe("Pill", () => {
  it("renders a stage label with the bucket tone (WON -> good)", () => {
    render(<Pill stage="WON" />);
    const el = screen.getByText("Won");
    expect(el).toBeInTheDocument();
    expect(el.className).toContain("text-good");
  });

  it("maps a LOST stage to the bad tone", () => {
    render(<Pill stage="LOST" />);
    const el = screen.getByText("Lost");
    expect(el.className).toContain("text-bad");
  });

  it("maps an open stage (LEAD) to the warn tone", () => {
    render(<Pill stage="LEAD" />);
    const el = screen.getByText("Lead");
    expect(el.className).toContain("text-warn");
  });

  it("renders generic tone + label mode", () => {
    render(<Pill tone="bad" label="Overdue" />);
    const el = screen.getByText("Overdue");
    expect(el).toBeInTheDocument();
    expect(el.className).toContain("text-bad");
  });

  it("falls back to the neutral tone when neither stage nor tone is given", () => {
    render(<Pill label="Draft" />);
    const el = screen.getByText("Draft");
    expect(el.className).toContain("text-muted");
  });
});
