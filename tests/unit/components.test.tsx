import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";
import { PriceDisplay } from "@/components/product/price-display";

describe("Button", () => {
  it("defaults to type=button so it never submits a form by accident", () => {
    render(<Button>Add</Button>);
    expect(screen.getByRole("button", { name: "Add" })).toHaveAttribute("type", "button");
  });
});

describe("PriceDisplay", () => {
  it("shows discount and an accessible original price", () => {
    render(<PriceDisplay mrp={599900} selling={399900} />);
    expect(screen.getByText("33% off")).toBeInTheDocument();
    expect(screen.getByText(/Original price/)).toBeInTheDocument();
  });
  it("shows only the price when not discounted", () => {
    render(<PriceDisplay mrp={100000} selling={100000} />);
    expect(screen.queryByText(/off/)).not.toBeInTheDocument();
  });
});
