import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RoleBadge } from "@/components/RoleBadge";

describe("RoleBadge", () => {
  it("renders the ADMIN label with the primary variant", () => {
    render(<RoleBadge role="ADMIN" />);
    const el = screen.getByText("Admin");
    expect(el).toBeInTheDocument();
    expect(el.className).toContain("text-primary");
  });

  it("renders the MANAGER label with the accent variant", () => {
    render(<RoleBadge role="MANAGER" />);
    const el = screen.getByText("Manager");
    expect(el.className).toContain("text-accent");
  });

  it("renders the STAFF label with the muted variant", () => {
    render(<RoleBadge role="STAFF" />);
    const el = screen.getByText("Staff");
    expect(el.className).toContain("text-muted");
  });
});
