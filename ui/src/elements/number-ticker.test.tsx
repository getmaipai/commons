import { describe, expect, test } from "bun:test";
import { render } from "@testing-library/react";
import { i18n as lingui } from "@lingui/core";
import { NumberTicker } from "./number-ticker";

describe("NumberTicker", () => {
  test("renders its label with the contrast-safe muted foreground token", () => {
    const view = render(<NumberTicker value={42} label="People" />);

    const label = view.getByText("People");
    expect(label.className).toContain("text-muted-foreground");
    expect(label.className).not.toContain("text-foreground/35");
  });

  test("groups digits the way the active locale does", () => {
    const before = lingui.locale;
    lingui.load("es", {});
    lingui.activate("es");
    try {
      const view = render(<NumberTicker value={12345} label="Tokens" />);
      expect(view.container.querySelector("[aria-label]")?.getAttribute("aria-label")).toBe("12.345");
    } finally {
      lingui.activate(before || "en-US");
    }
  });
});
