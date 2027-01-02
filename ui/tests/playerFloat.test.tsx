import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { Player } from "@/kit/primitives/Player";

afterEach(cleanup);

const float = (props: Partial<Parameters<typeof Player>[0]> = {}) => render(<Player src="/fixture-v" kind="video" layout="mini" placement="float" title="Fixture" onExpand={() => {}} onClose={() => {}} {...props} />);

describe("floating video mini player", () => {
  test("shows the picture with previous, next, full screen and close", () => {
    const onNext = mock(() => {}), onPrevious = mock(() => {});
    const view = float({ onNext, onPrevious });
    expect((view.container.querySelector("[data-slot=player-media]") as HTMLElement).style.display).toBe("");
    fireEvent.click(view.getByRole("button", { name: "Next" }));
    fireEvent.click(view.getByRole("button", { name: "Previous" }));
    expect(onNext).toHaveBeenCalled();
    expect(onPrevious).toHaveBeenCalled();
    expect(view.container.querySelector("media-fullscreen-button, [aria-label='Full screen']")).toBeTruthy();
    expect(view.getByRole("button", { name: /^Close player: Fixture/ })).toBeTruthy();
  });

  test("moves and resizes from the keyboard, within its limits", () => {
    const view = float();
    const box = view.container.querySelector("[data-slot=player]") as HTMLElement;
    fireEvent.keyDown(view.getByRole("button", { name: "Move the video" }), { key: "ArrowLeft" });
    expect(box.style.transform).toBe("translate(-16px, 0px)");
    const grip = view.getByRole("button", { name: "Resize the video" });
    const start = parseInt(box.style.width, 10);
    fireEvent.keyDown(grip, { key: "ArrowLeft" });
    expect(parseInt(box.style.width, 10)).toBe(start + 16);
    for (let i = 0; i < 60; i += 1) fireEvent.keyDown(grip, { key: "ArrowRight" });
    expect(parseInt(box.style.width, 10)).toBe(220);
  });

  test("drags with the pointer", () => {
    const view = float();
    const box = view.container.querySelector("[data-slot=player]") as HTMLElement;
    const handle = view.getByRole("button", { name: "Move the video" });
    fireEvent.pointerDown(handle, { clientX: 300, clientY: 300, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 260, clientY: 250, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientX: 260, clientY: 250, pointerId: 1 });
    expect(box.style.transform).toBe("translate(-40px, -50px)");
  });
});

describe("automatic picture in picture", () => {
  test("is set on the video only when asked for", () => {
    const on = render(<Player src="/fixture-v" kind="video" title="A" autoPip />);
    expect(on.container.querySelector("video")!.hasAttribute("autopictureinpicture")).toBe(true);
    cleanup();
    const off = render(<Player src="/fixture-v" kind="video" title="B" />);
    expect(off.container.querySelector("video")!.hasAttribute("autopictureinpicture")).toBe(false);
  });
});
