// Additive Button layout variants (RULE9-COMMONS-VARIANTS-01): the default
// look is unchanged, and each variant adds only its own classes.
import { describe, expect, test, afterEach } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { Button, buttonVariants } from "@/kit/ui/button";

afterEach(cleanup);

const cls = (el: HTMLElement) => el.className.split(/\s+/);

describe("Button layout variants", () => {
  test("a Button that sets none of them renders the pre-variant classes", () => {
    const el = render(<Button>Save</Button>).getByRole("button");
    const c = cls(el);
    expect(c).toContain("justify-center");
    expect(c).toContain("whitespace-nowrap");
    expect(c).toContain("h-12");
    expect(c).not.toContain("w-full");
    expect(c).not.toContain("justify-start");
    expect(c).not.toContain("h-auto");
    expect(c).not.toContain("whitespace-normal");
  });

  test("explicit defaults equal omitted props", () => {
    expect(buttonVariants({ align: "center", height: "fixed", width: "auto", wrap: "nowrap" })).toBe(
      buttonVariants({}),
    );
  });

  test("align=start replaces centering", () => {
    const c = cls(render(<Button align="start">Row</Button>).getByRole("button"));
    expect(c).toContain("justify-start");
    expect(c).not.toContain("justify-center");
  });

  test("height=auto replaces the fixed height and keeps the 48px floor", () => {
    const c = cls(render(<Button height="auto">Row</Button>).getByRole("button"));
    expect(c).toContain("h-auto");
    expect(c).toContain("min-h-12");
    expect(c).not.toContain("h-12");
  });

  test("width=full fills the row", () => {
    expect(cls(render(<Button width="full">Row</Button>).getByRole("button"))).toContain("w-full");
  });

  test("wrap=wrap lets long text wrap", () => {
    const c = cls(render(<Button wrap="wrap">A long label</Button>).getByRole("button"));
    expect(c).toContain("whitespace-normal");
    expect(c).not.toContain("whitespace-nowrap");
  });

  test("the variants combine with size and variant", () => {
    const c = cls(
      render(
        <Button variant="ghost" size="sm" align="start" height="auto" width="full" wrap="wrap">
          x
        </Button>,
      ).getByRole("button"),
    );
    expect(c).toEqual(expect.arrayContaining(["justify-start", "h-auto", "w-full", "whitespace-normal"]));
  });
});

describe("Button inverse variant (MEDIA-PLAYER-01)", () => {
  test("fills with the text color and keeps the 48px floor", () => {
    const { getByRole } = render(<Button variant="inverse">Play</Button>);
    const cls = getByRole("button").className;
    expect(cls).toContain("bg-foreground");
    expect(cls).toContain("text-background");
    expect(cls).toContain("h-12");
  });
});

describe("Button glass and control options (PRO-LOOK-KIT-01a)", () => {
  test("glass uses the shared glass surface tokens", () => {
    const c = cls(render(<Button variant="glass">Play</Button>).getByRole("button"));
    expect(c).toEqual(expect.arrayContaining([
      "rounded-full", "bg-[var(--surface-glass)]", "text-foreground",
      "backdrop-blur-[var(--glass-blur)]", "shadow-[var(--shadow-glass)]",
      "hover:bg-[var(--surface-glass)]/80",
    ]));
  });

  test("the icon size keeps its painted box at 44 px or more even when the density multiplier shrinks size-12", () => {
    const icon = cls(render(<Button size="icon" aria-label="Play" />).getByRole("button"));
    expect(icon).toContain("size-12");
    expect(icon).toContain("min-h-[44px]");
    expect(icon).toContain("min-w-[44px]");
  });

  test("control and icon-control sizes keep the 48px hit area", () => {
    const control = cls(render(<Button size="control">Save</Button>).getByRole("button"));
    expect(control).toContain("h-[var(--control-height)]");
    expect(control).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
    cleanup();
    const icon = cls(render(<Button size="icon-control" aria-label="Search" />).getByRole("button"));
    expect(icon).toContain("size-[var(--control-height)]");
    expect(icon).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
  });

  test("default options retain their previous classes", () => {
    const el = render(<Button>Save</Button>).getByRole("button");
    expect(buttonVariants({ variant: "default", size: "default" })).toBe(buttonVariants({}));
    expect(el.className).toContain("rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-12 px-4 py-2 text-base has-[>svg]:px-3");
  });
});
