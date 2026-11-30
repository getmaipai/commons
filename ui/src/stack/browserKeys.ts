// What a person's key press becomes on the hosted browser's socket. The machine is Linux Chromium, so a Mac's Cmd and Option are
// translated into the keys Linux uses for the same edit (Cmd+A is Ctrl+A, Cmd+Left is Home, Option+Backspace is Ctrl+Backspace), and every
// press carries its held modifiers as bits (alt 1, ctrl 2, meta 4, shift 8) so select all, undo, Shift+Arrow and the like reach the page.
import type { StackBrowserInput } from "./StackClient";

export interface KeyEventLike { key: string; code: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }
type KeyMessage = Extract<StackBrowserInput, { t: "key" }>;

const ALT = 1, CTRL = 2, SHIFT = 8;
const MODIFIER_KEYS = new Set(["Control", "Shift", "Alt", "Meta", "AltGraph", "CapsLock", "NumLock", "OS", "Fn"]);

const press = (key: string, mods: number): KeyMessage[] => [
  { t: "key", type: "down", key, ...(mods ? { mods } : {}) },
  { t: "key", type: "up", key, ...(mods ? { mods } : {}) },
];

export function isMac(platform: string): boolean { return /mac|iphone|ipad/i.test(platform); }

export function keyMessages(event: KeyEventLike, mac: boolean): KeyMessage[] {
  if (MODIFIER_KEYS.has(event.key)) return [];
  let mods = (event.shiftKey ? SHIFT : 0) | (event.altKey ? ALT : 0) | (event.ctrlKey ? CTRL : 0);
  const key = event.key;
  if (mac) {
    // Cmd (and Option for words) never reach the machine as themselves; each becomes the Linux key for the same edit.
    if (event.metaKey) {
      const shift = mods & SHIFT;
      if (key === "ArrowLeft") return press("Home", shift);
      if (key === "ArrowRight") return press("End", shift);
      if (key === "ArrowUp") return press("Home", shift | CTRL);
      if (key === "ArrowDown") return press("End", shift | CTRL);
      if (key === "Backspace") return [...press("Home", SHIFT), ...press("Backspace", 0)];
      mods = (mods & ~ALT) | CTRL;
    } else if (event.altKey && (key === "ArrowLeft" || key === "ArrowRight" || key === "Backspace" || key === "Delete")) {
      mods = (mods & ~ALT) | CTRL;
    } else if (event.altKey && key.length === 1) {
      return [{ t: "key", type: "char", key, text: key }]; // Option+letter types the accented or symbol character the Mac produced
    }
  }
  if (key.length === 1 && (mods & (CTRL | ALT)) === 0) return [{ t: "key", type: "char", key, text: key }];
  return press(key, mods);
}
