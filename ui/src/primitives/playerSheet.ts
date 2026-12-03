import { useEffect, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from "react";

/** Controls inside the sheet the Tab key can reach, in document order. */
const FOCUSABLE = "button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

/** Parts of the Player that own Escape themselves (the rate menu and the rate chips): their dismiss runs first. */
const OWNS_ESCAPE = "[role=menu], [data-slot=player-rate-chips]";

/**
 * K6: the full-size sheet's keys. Escape calls `onClose`, unless an open menu or popover already took it (it marks the
 * event handled). Tab and Shift+Tab wrap from the last control to the first and back, so focus never leaves the sheet
 * for the page behind it. Returns true when it handled the key.
 */
export function handleSheetKey(event: ReactKeyboardEvent<HTMLElement>, root: HTMLElement | null, onClose?: () => void): boolean {
  const target = event.target as HTMLElement;
  if (event.key === "Escape") {
    if (event.defaultPrevented || target.closest(OWNS_ESCAPE) || !onClose) return false;
    event.preventDefault();
    onClose();
    return true;
  }
  if (event.key !== "Tab" || !root || !root.contains(target) || target.closest(OWNS_ESCAPE)) return false;
  const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.closest("[hidden], [inert]") && !el.closest("[data-slot=player-media]"));
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return false;
  if (event.shiftKey && (target === first || target === root)) {
    event.preventDefault();
    last.focus();
    return true;
  }
  if (!event.shiftKey && target === last) {
    event.preventDefault();
    first.focus();
    return true;
  }
  return false;
}

/** K6: while the sheet is open, focus starts on its close button and goes back to whatever had it when the sheet leaves. */
export function useSheetFocus(active: boolean, rootRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (!active) return;
    const before = typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
    const root = rootRef.current;
    const start = root?.querySelector<HTMLElement>("[data-slot=player-close]") ?? root;
    start?.focus({ preventScroll: true });
    return () => {
      if (before && before.isConnected) before.focus({ preventScroll: true });
    };
  }, [active, rootRef]);
}
