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

test("card buttons sit on the art with their own names", async () => {
  const { MediaShelf } = await import("@/kit/primitives/MediaShelf");
  const view = render(
    <MediaShelf<{ id: string; title: string }> items={[{ id: "a", title: "Clip" }]} getKey={(row) => row.id} getLabel={(row) => row.title} renderItem={(row) => row.title} heading="Row" onPlay={() => {}}
      cardButtons={(row: { title: string }) => <button type="button" aria-label={`Watch later: ${row.title}`}>w</button>} />,
  );
  expect(view.getByRole("button", { name: "Watch later: Clip" }).parentElement?.getAttribute("data-slot")).toBe("media-tile-buttons");
});
