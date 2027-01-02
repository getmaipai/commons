import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { useState } from "react";
import { Citation } from "./inline-citation";

afterEach(cleanup);

function Harness({ href, tourId }: { href?: string; tourId?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p>
        Frogs live near ponds
        <Citation index={0} source={{ domain: "example.com", title: "All about frogs", detail: "CC BY-SA", href }} open={open} onOpenChange={setOpen} tourId={tourId} />
      </p>
      <button type="button">elsewhere</button>
    </div>
  );
}

const tap = (el: Element) => {
  fireEvent.pointerDown(el, { pointerType: "touch" });
  fireEvent.click(el);
};

describe("Citation on a touch screen", () => {
  test("citation renders data-tour when set and omits it otherwise", () => {
    const view = render(<Harness tourId="chat.source" />);
    expect(view.getByRole("button", { name: "1" }).getAttribute("data-tour")).toBe("chat.source");
    cleanup();
    const plain = render(<Harness />);
    expect(plain.getByRole("button", { name: "1" }).hasAttribute("data-tour")).toBe(false);
  });
  test("a tap on a chip without a link opens the excerpt, a second tap closes it", async () => {
    const view = render(<Harness />);
    const chip = view.getByRole("button", { name: "1" });
    tap(chip);
    expect(await view.findByText("All about frogs")).toBeTruthy();
    tap(chip);
    await waitFor(() => expect(view.queryByText("All about frogs")).toBeNull());
    // The same allowance as the test below: a loaded machine pushed it past the default 5 s (three lands in a row, 2027-01-02).
  }, 20_000);

  test("a tap elsewhere closes it", async () => {
    const view = render(<Harness />);
    tap(view.getByRole("button", { name: "1" }));
    expect(await view.findByText("All about frogs")).toBeTruthy();
    fireEvent.pointerDown(view.getByRole("button", { name: "elsewhere" }), { pointerType: "touch" });
    await waitFor(() => expect(view.queryByText("All about frogs")).toBeNull());
    // Takes about 1 s alone; on a loaded machine the full suite pushed it past the default 5 s.
  }, 20_000);

  test("a chip with a link stays a link and a tap does not open the card", () => {
    const view = render(<Harness href="https://example.com/frogs" />);
    const chip = view.getByRole("link", { name: "1" });
    expect(chip.getAttribute("href")).toBe("https://example.com/frogs");
    tap(chip);
    expect(view.queryByText("All about frogs")).toBeNull();
  });

  test("a keyboard activation after a touch tap does not toggle the card", async () => {
    const view = render(<Harness />);
    const chip = view.getByRole("button", { name: "1" });
    tap(chip);
    expect(await view.findByText("All about frogs")).toBeTruthy();
    fireEvent.click(chip); // no pointerdown: a keyboard press
    expect(view.queryByText("All about frogs")).toBeTruthy();
  });
});
