import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { SceneTile } from "./scene-tile";
const realSetTimeout = window.setTimeout;
const realClearTimeout = window.clearTimeout;
let pending: Map<number, () => void>;
let nextId: number;
beforeEach(() => {
  pending = new Map();
  nextId = 1;
  window.setTimeout = ((fn: () => void) => { const id = nextId++; pending.set(id, fn); return id; }) as unknown as typeof setTimeout;
  window.clearTimeout = ((id: number) => { pending.delete(id); }) as unknown as typeof clearTimeout;
});
afterEach(() => { cleanup(); window.setTimeout = realSetTimeout; window.clearTimeout = realClearTimeout; });

describe("SceneTile", () => { test("activates on press and names room",()=>{let n=0;const v=render(<SceneTile name="Movie" room="Den" onActivate={()=>n++}/>);fireEvent.click(v.getByRole("button",{name:"Movie"}));expect(n).toBe(1);expect(v.getByText("Den")).toBeTruthy();}); test("keeps label readable",()=>{const v=render(<SceneTile name="Movie" room="Den" onActivate={()=>{}}/>);expect(v.getByRole("button",{name:"Movie"})).toBeTruthy();}); });

describe("SceneTile timer", () => {
  test("unmounting clears the pending reset timer", () => {
    const v = render(<SceneTile name="Movie" room="Den" onActivate={() => {}} />);
    fireEvent.click(v.getByRole("button", { name: "Movie" }));
    expect(pending.size).toBe(1);
    v.unmount();
    expect(pending.size).toBe(0);
  });
  test("a second press replaces the earlier timer instead of stacking one", () => {
    const v = render(<SceneTile name="Movie" room="Den" onActivate={() => {}} />);
    const b = v.getByRole("button", { name: "Movie" });
    fireEvent.click(b);
    fireEvent.click(b);
    expect(pending.size).toBe(1);
  });
});
