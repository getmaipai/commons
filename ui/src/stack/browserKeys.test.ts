import { describe, expect, test } from "bun:test";
import { keyMessages, type KeyEventLike } from "./browserKeys";

type KeyMessageLike = ReturnType<typeof keyMessages>[number];
const ev = (over: Partial<KeyEventLike>): KeyEventLike => ({ key: "a", code: "KeyA", ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...over });
const pair = (key: string, mods?: number): KeyMessageLike[] => [{ t: "key", type: "down", key, ...(mods ? { mods } : {}) }, { t: "key", type: "up", key, ...(mods ? { mods } : {}) }];

describe("keyMessages", () => {
  test("a printable character is typed as text", () => {
    expect(keyMessages(ev({ key: "a" }), false)).toEqual([{ t: "key", type: "char", key: "a", text: "a" }]);
    expect(keyMessages(ev({ key: "A", shiftKey: true }), true)).toEqual([{ t: "key", type: "char", key: "A", text: "A" }]);
  });
  test("Ctrl+A on a PC carries Ctrl", () => {
    expect(keyMessages(ev({ key: "a", ctrlKey: true }), false)).toEqual(pair("a", 2));
  });
  test("Cmd+A on a Mac becomes Ctrl+A", () => {
    expect(keyMessages(ev({ key: "a", metaKey: true }), true)).toEqual(pair("a", 2));
    expect(keyMessages(ev({ key: "Z", metaKey: true, shiftKey: true }), true)).toEqual(pair("Z", 10));
  });
  test("Cmd+Arrow on a Mac is Home, End, Ctrl+Home, Ctrl+End and keeps Shift", () => {
    expect(keyMessages(ev({ key: "ArrowLeft", metaKey: true }), true)).toEqual(pair("Home"));
    expect(keyMessages(ev({ key: "ArrowRight", metaKey: true, shiftKey: true }), true)).toEqual(pair("End", 8));
    expect(keyMessages(ev({ key: "ArrowUp", metaKey: true }), true)).toEqual(pair("Home", 2));
    expect(keyMessages(ev({ key: "ArrowDown", metaKey: true }), true)).toEqual(pair("End", 2));
  });
  test("Option+Arrow and Option+Backspace on a Mac move and delete by word (Ctrl on the machine)", () => {
    expect(keyMessages(ev({ key: "ArrowLeft", altKey: true }), true)).toEqual(pair("ArrowLeft", 2));
    expect(keyMessages(ev({ key: "Backspace", altKey: true }), true)).toEqual(pair("Backspace", 2));
  });
  test("Cmd+Backspace on a Mac deletes to the line start", () => {
    expect(keyMessages(ev({ key: "Backspace", metaKey: true }), true)).toEqual([...pair("Home", 8), ...pair("Backspace")]);
  });
  test("Shift+Arrow and Ctrl+Backspace pass through on a PC", () => {
    expect(keyMessages(ev({ key: "ArrowRight", shiftKey: true }), false)).toEqual(pair("ArrowRight", 8));
    expect(keyMessages(ev({ key: "Backspace", ctrlKey: true }), false)).toEqual(pair("Backspace", 2));
  });
  test("a modifier key alone sends nothing, and Meta on a PC is ignored", () => {
    expect(keyMessages(ev({ key: "Control", ctrlKey: true }), false)).toEqual([]);
    expect(keyMessages(ev({ key: "Meta", metaKey: true }), true)).toEqual([]);
    expect(keyMessages(ev({ key: "Shift", shiftKey: true }), false)).toEqual([]);
    expect(keyMessages(ev({ key: "Enter" }), false)).toEqual(pair("Enter"));
  });
});
