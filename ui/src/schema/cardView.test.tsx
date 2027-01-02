import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { CardViewToggle, useCardView } from "@/kit/primitives/CardViewToggle";

afterEach(() => { cleanup(); window.localStorage.clear(); });

function Shelf({ name }: { name: string }) {
  const [view] = useCardView();
  return <p>{name}: {view}</p>;
}

test("one card-shape switch drives every shelf that follows it, and the choice is kept", () => {
  const view = render(<><CardViewToggle /><Shelf name="home" /><Shelf name="source" /></>);
  expect(view.getByText("home: wide")).toBeTruthy();
  fireEvent.click(view.getByRole("radio", { name: "Tall cards" }));
  expect(view.getByText("home: tall")).toBeTruthy();
  expect(view.getByText("source: tall")).toBeTruthy();
  expect(window.localStorage.getItem("maipai:card-view")).toBe("tall");
  fireEvent.click(view.getByRole("radio", { name: "List" }));
  expect(view.getByText("source: list")).toBeTruthy();
});
