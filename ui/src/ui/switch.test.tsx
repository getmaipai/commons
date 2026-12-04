import { describe, expect, test } from "bun:test";
import { render } from "@testing-library/react";
import { Switch } from "@/kit/ui/switch";

describe("Switch", () => {
  test("lg is a 40 by 24 track", () => {
    const { container } = render(<Switch size="lg" />);
    const control = container.querySelector('[data-slot="switch"]');
    expect(control).toHaveAttribute("data-size", "lg");
    expect(control).toHaveClass("data-[size=lg]:h-[var(--ctl-l)]", "data-[size=lg]:w-[var(--ctl-l)]");
  });
});
