import { createContext, type ReactNode } from "react";
import type { PlayerVoiceover } from "@/kit/primitives/Player";
import { i18n } from "@/kit/i18n";

// MEDIA-PLAYER-01: the schema `play` action hands a media item to the host. The page never
// plays anything itself: Home's shell (its one audio session, AUDIO-SESSION-01) provides this
// context and decides what playing means (open the Watch page, start the docked bar, refuse an
// item the person may not see). Without a host the action is refused with PLAY_UNAVAILABLE.

export interface MediaItemRef {
  id: string;
  src: string;
  kind: "video" | "audio";
  title: string;
  subtitle?: string;
  poster?: string;
  /** ADULT-LOCK-01: the item is adult-only. The kit never hands such an item to the host (`mediaFor`, the `play` action): it
   * plays only inside its own page's player, with no mini player, dock, audio session or Media Session entry. A host that is
   * handed one anyway (a registration made outside the kit) refuses it with `refuseAdultOnly`. Absent or false: unchanged. */
  adultOnly?: boolean;
}

/** ADULT-LOCK-01: the plain line shown when an adult-only item is asked to play anywhere but its own page. */
export const ADULT_ONLY_PAGE_ONLY = "This item plays only on its own page. Open it there.";

export function adultOnlyPageOnly(): string {
  return i18n._({ id: "ui.This item plays only on its own page. Open it there.", message: "This item plays only on its own page. Open it there." });
}

/** ADULT-LOCK-01: the one rule for a host's media store (`createMediaStore`, `mediaFor`): an item that carries `adultOnly: true`
 * is never registered or given an element. Returns true when the item must be refused. */
export function refuseAdultOnly(item: { adultOnly?: boolean }): boolean {
  return item.adultOnly === true;
}

/** HANDOFF-01c: what the `play` action adds. `position_s` is the action's start position, resolved to a finite number >= 0
 * (absent when the action has none or its value did not resolve to one). */
export interface MediaPlayOptions {
  position_s?: number;
}

/** HANDOFF-01c: one other screen the person could continue on. */
export interface CastTarget {
  id: string;
  name: string;
  kind: string;
}

export interface MediaHost {
  /** Opens the host's existing ShareDialog for the typed item reference. */
  shareWith?(item: { kind: string; id: string }): void;
  /** Opens the standard item picker sheet and resolves the chosen row, or null when dismissed. */
  choose?(config: { bind: import("@/kit/schema/types").Binding; item_key_field: string; item_label_field: string; item_subtitle_field?: string; title: string; empty_state: string }): Promise<Record<string, unknown> | null>;
  /** Asks the host for a fresh secret tied to one row. The host owns the dialog and credential check; null means cancelled. */
  confirmFresh?(item: { id: string }, opts: { title?: string; description?: string; actionLabel?: string }): Promise<{ ticket: string } | null>;
  /** Lets a Play button show Pause for the item that is playing now. */
  /** AD-MARK-01: a tap on a status mark (an episode row or the player's tool row). Return true when the host handled it (it opens its own sheet); false or absent lets the node's `on_mark` action run. */
  markTap?(markId: string, item: Record<string, unknown>): boolean;
  /** A control drawn at the end of the title row under a player (Home's episode 3-dot menu). Called during render with the bound item. */
  detailsTitleAction?(item: Record<string, unknown>): ReactNode;
  /** A small status in the top-end corner of an audio player (Home's one-word ad-scan state). Called during render with the bound item. */
  playerStatus?(item: Record<string, unknown>): ReactNode;
  playback?: { subscribe(listener: () => void): () => void; isPlaying(mediaId: string): boolean; pause(mediaId: string): void };
  /** `mediaId` is the action's `media_id` with its `{field}` placeholders filled; `item` is the bound row it fired for. */
  onPlay(mediaId: string, item: Record<string, unknown>, options?: MediaPlayOptions): void | Promise<void>;
  /** MEDIA-POLISH-01: the element a `player` node plays this item in. A host that returns one owns it (Home's audio
   * session keeps it playing in the docked mini bar after the page closes); the same item must get the same element.
   * Absent, or null: the Player makes its own element and playback stops with the page. Called during render. */
  mediaFor?(item: MediaItemRef): HTMLMediaElement | null;
  /** The spoken DJ line (a hub audio address) the Player plays over this item, or undefined for none; called during render for an item the host owns the element of; must return the same object while the line is unchanged so the Player does not restart it. */
  voiceoverFor?(item: MediaItemRef): PlayerVoiceover | undefined;
  /** HANDOFF-01c: the other screens this person could continue `item` on. Called each time the player's cast menu opens.
   * Absent: the `player` node draws no cast menu. */
  castTargets?(item: Record<string, unknown>): Promise<CastTarget[]>;
  /** HANDOFF-01c: send `item` to one target at `position_s`. Absent: the `player` node draws no cast menu. A rejection
   * is shown under the player with its message. */
  /** VIDEO-CREATE-02: opens the host's media picker (the Library, or an upload) for a `prompt_bar` reference slot of this kind and
   * resolves with the chosen file id and an optional thumbnail address, or null when the person cancels. Absent: the slot
   * stays empty and is disabled, because the kit has no uploader of its own. */
  /** EDITOR-HANDOFF: opens one of the host's own forms with a picture in place and starts nothing (`video_create`: the Video app's Create form with the picture as its start picture). A package page cannot navigate outside its own package, so a hand-off to another app goes through the host. Absent: the control that asks for it is drawn disabled with the reason. */
  handOff?(to: "video_create", item: { file: string }): void;
  pickMedia?(kind: "picture" | "character" | "place" | "prop" | "audio" | "video"): Promise<{ id: string; thumb?: string } | null>;
  /** VIDEO-UI-03 (K8): the one plain line to show instead of a control that starts a picture or a clip while that engine is not
   * ready ("Video is not ready yet. Try again in a minute."), or undefined when it is ready. A `prompt_bar` with `starts` uses it as
   * its `disabledReason`. Called during render, so it may read a query. Absent: nothing is disabled. */
  makingNotice?(kind: "picture" | "video"): string | undefined;
  /** ONE-COMPOSER (COMPOSER-03): the modes of the one composer, from the host's list for this person (Home's `GET /api/composer/modes`).
   * A `prompt_bar` with `layout: "chat"` on a Create page then draws the kit composer with a mode pill: its own page's mode shows
   * the node's placeholder, chips, slots and Quality, the others only their name and icon, and picking one calls `onModeChange`
   * with the words typed so far (the host opens that mode's page with the draft). `quality` lists the tier ids this person may pick
   * in the current mode; absent, the node's own tiers stand. */
  composer?: {
    modes: readonly { id: string; label: string; icon: string; primaryLabel: string }[];
    current: string;
    onModeChange(id: string, draft: { text: string }): void;
    quality?: readonly string[];
    /** The Presets pill of the current mode's page (templates, styles, formats): one popover over the chips the host lists. */
    presets?: import("@/kit/elements/composer-parts").ComposerPresetsData;
  };
  /** VIDEO-CREATE-02: turns a package asset path (a card's `media`) into an address. Absent: `/api/plugins/<package>/assets/<path>`. */
  assetUrl?(packageId: string, path: string): string;
  castTo?(targetId: string, item: Record<string, unknown>, position_s: number): Promise<void>;
  /** NOW-PLAYING-01: the host's play mode. When present, a `player` node in the audio layout draws shuffle and repeat buttons
   * (repeat "one" shows a 1 badge) and calls these to change it; the host re-provides this context when the mode changes. */
  playMode?: { shuffle: boolean; repeat: "off" | "all" | "one"; onShuffle(): void; onRepeat(): void };
  /** NOW-PLAYING-01: opens the host's Up next list. When present, an audio `player` node draws the queue button. */
  openQueue?(): void;
}

export const MediaHostContext = createContext<MediaHost | null>(null);

export const PLAY_UNAVAILABLE = "Playing is not set up on this screen. Open the item from its app.";

export function playUnavailable(): string {
  return i18n._({ id: "ui.Playing is not set up on this screen. Open the item from its app.", message: "Playing is not set up on this screen. Open the item from its app." });
}
