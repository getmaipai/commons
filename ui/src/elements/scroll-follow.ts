// CHAT-10: when a thread follows its end. One pure decision, used by the
// Thread's viewport hook. Distances are pixels from the bottom edge.

/** Content grows: keep following only when the person was this close. */
export const FOLLOW_WITHIN = 80;
/** Scrolled up past this: stop following and show "Jump to latest". */
export const LEAVE_BEYOND = 48;
/** Scrolled back within this: follow again and hide the button. */
export const RESUME_WITHIN = 12;

export interface FollowState {
  following: boolean;
  showJump: boolean;
}

export type FollowEvent =
  /** The person scrolled; `distance` is measured now. */
  | { type: "scroll"; distance: number }
  /** Content got taller (streaming); `distance` is measured before the growth. */
  | { type: "grew"; distance: number }
  /** A message was sent, the jump button was pressed, or a thread opened. */
  | { type: "send" | "jump" | "open" }
  /** The reply's first line reached the top and the view stays there (`followLimit`). */
  | { type: "hold" }
  /** Older messages were added above: nothing changes. */
  | { type: "prepend" };

export const INITIAL_FOLLOW: FollowState = { following: true, showJump: false };

export function nextFollow(state: FollowState, event: FollowEvent): FollowState {
  switch (event.type) {
    case "send":
    case "jump":
    case "open":
      return INITIAL_FOLLOW;
    case "hold":
      return { following: false, showJump: true };
    case "prepend":
      return state;
    case "scroll":
      if (state.following) {
        return event.distance > LEAVE_BEYOND ? { following: false, showJump: true } : state;
      }
      return event.distance <= RESUME_WITHIN ? INITIAL_FOLLOW : state;
    case "grew":
      if (state.following && event.distance > FOLLOW_WITHIN) return { following: false, showJump: true };
      return state;
  }
}
