"use client";

import { useAuiEvent } from "@assistant-ui/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { INITIAL_FOLLOW, nextFollow, type FollowEvent, type FollowState } from "./scroll-follow";

const distanceFromBottom = (el: HTMLElement) => el.scrollHeight - el.clientHeight - el.scrollTop;
const MESSAGE_SELECTOR = "[data-message-id]";

/**
 * CHAT-10: the Thread's follow rules (see `scroll-follow.ts`). Follows the end
 * while content grows, shows `showJump` once the person scrolls away, keeps
 * the scroll anchor when older messages are prepended. Returns the state and
 * `jump`, which the "Jump to latest" button calls.
 */
export function useScrollFollow(viewport: HTMLElement | null): FollowState & { jump: () => void } {
  const [state, setState] = useState<FollowState>(INITIAL_FOLLOW);
  const stateRef = useRef<FollowState>(INITIAL_FOLLOW);
  const apply = useCallback((event: FollowEvent) => {
    const next = nextFollow(stateRef.current, event);
    stateRef.current = next;
    setState((prev) => (prev.following === next.following && prev.showJump === next.showJump ? prev : next));
  }, []);

  useEffect(() => {
    if (!viewport) return;
    let lastHeight = viewport.scrollHeight;
    let lastDistance = distanceFromBottom(viewport);
    let firstId = viewport.querySelector(MESSAGE_SELECTOR)?.getAttribute("data-message-id") ?? null;

    const toBottom = () => {
      viewport.scrollTop = viewport.scrollHeight - viewport.clientHeight;
      lastDistance = distanceFromBottom(viewport);
    };
    const onScroll = () => {
      lastDistance = distanceFromBottom(viewport);
      apply({ type: "scroll", distance: lastDistance });
    };
    const onChange = () => {
      const height = viewport.scrollHeight;
      const currentFirst = viewport.querySelector(MESSAGE_SELECTOR)?.getAttribute("data-message-id") ?? null;
      if (height === lastHeight) {
        firstId = currentFirst;
        return;
      }
      const growth = height - lastHeight;
      const prepended = growth > 0 && firstId !== null && currentFirst !== firstId && viewport.querySelector(`[data-message-id="${CSS.escape(firstId)}"]`) !== null;
      firstId = currentFirst;
      lastHeight = height;
      if (prepended) {
        apply({ type: "prepend" });
        viewport.scrollTop += growth;
        lastDistance = distanceFromBottom(viewport);
        return;
      }
      const before = lastDistance;
      apply({ type: "grew", distance: before });
      if (stateRef.current.following) toBottom();
      else lastDistance = distanceFromBottom(viewport);
    };

    viewport.addEventListener("scroll", onScroll, { passive: true });
    const mutations = new MutationObserver(onChange);
    mutations.observe(viewport, { childList: true, subtree: true, characterData: true });
    const resizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onChange);
    resizes?.observe(viewport);
    for (const child of Array.from(viewport.children)) resizes?.observe(child);
    return () => {
      viewport.removeEventListener("scroll", onScroll);
      mutations.disconnect();
      resizes?.disconnect();
    };
  }, [viewport, apply]);

  const jump = useCallback(() => apply({ type: "jump" }), [apply]);
  useAuiEvent("thread.runStart", () => apply({ type: "send" }));
  useAuiEvent("threads.selectionChanged", () => apply({ type: "open" }));
  return { ...state, jump };
}
