import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { Sources } from "./sources";

const source = { title: "Likes oat milk", url: "https://example.com/a", domain: "example.com" };
afterEach(() => cleanup());
describe("Sources trigger label", () => {
  test("says Sources by default", () => {
    const view = render(<Sources sources={[source]} open={false} onOpenChange={() => {}} />);
    expect(view.getByText("Sources")).toBeTruthy();
  });
  test("says the caller's word when one is given, and keeps the count", () => {
    const view = render(<Sources sources={[source]} open={false} onOpenChange={() => {}} label="Used memory" />);
    expect(view.getByText("Used memory")).toBeTruthy();
    expect(view.queryByText("Sources")).toBeNull();
    expect(view.container.textContent).toContain("1");
  });
});
