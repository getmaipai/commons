import { Children, cloneElement, isValidElement, useEffect, useRef, useState, type ComponentProps, type ImgHTMLAttributes, type ReactElement, type ReactNode, type RefObject } from "react";
import { Card } from "@/kit/primitives/Card";
import { SafeImage, type SafeImageFallbackArt } from "@/kit/primitives/SafeImage";
import { Button } from "@/kit/ui/button";
import { EmptyState, type EmptyStateActionVariant } from "@/kit/primitives/EmptyState";
import { Section } from "@/kit/primitives/Section";
import { GRID_COLUMNS, SHELF_ITEM_WIDTH, type Density } from "@/kit/responsive";
import { getIcon } from "@/kit/icons";
import { eyebrow } from "@/kit/elements/surfaces";
import { CardSizeSlider, cardSizeStyle } from "@/kit/primitives/CardSizeSlider";
import { cn, FOCUS_RING } from "@/kit/utils";
import { useInsertedKeys } from "@/kit/hooks/useInsertedKeys";
import { useSurface } from "@/kit/useSurface";
import { LockTile, collapseLocked } from "@/kit/elements/adult-lock";
import { play, rewind, useMatches } from "@/kit/elements/option-cards";
import { LIKE_POP_CLASS, likeHaptic, useLikePop } from "@/kit/primitives/likeFeedback";
import { useReorder, type ReorderConfig } from "@/kit/primitives/reorder";
import { i18n } from "@/kit/i18n"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/kit/ui/dropdown-menu";
import { HIT_FLOOR } from "@/kit/utils";
import { ShelfSkeleton } from "@/kit/primitives/PageSkeleton";
import { ErrorState } from "@/kit/elements/error-state";
import { SelectModeToggle } from "@/kit/primitives/BatchBar";

/** The aspect ratios the kit will draw a media tile at. A closed set,
 * not a free string: docs/UI.md requires images and video to be fluid
 * "with declared aspect ratios", and a declared ratio is only useful if
 * every shelf in the product draws from the same short list. */
export type MediaAspect = "wide" | "square" | "poster";

const ASPECT_CLASSES: Record<MediaAspect, string> = {
  wide: "aspect-video",
  square: "aspect-square",
  poster: "aspect-[2/3]",
};

interface MediaShelfProps<T> {
  items: readonly T[];
  /** The bound shelf request failed. */
  error?: boolean;
  onErrorRetry?: () => void;
  getKey: (item: T) => string;
  /** The media itself (an image, a poster, a video still). The shelf
   * gives it a fluid box at the declared aspect ratio; the caller fills
   * that box and never sets a width or a height. */
  renderItem: (item: T) => ReactNode;
  /** Optional text under the tile, outside the aspect box, so a title
   * that wraps to two lines cannot crop the artwork. */
  renderCaption?: (item: T) => ReactNode;
  aspect?: MediaAspect;
  /** VIDEO-LD-01: a blurred, dimmed image fills the art box behind contained art. */
  look?: "default" | "backdrop";
  onSelect?: (item: T) => void;
  /** Optional row gate for tile selection; false rows stay plain surfaces. */
  isSelectable?: (item: T) => boolean;
  getLabel?: (item: T) => string;
  isSelected?: (item: T) => boolean;
  /** Compact uses the smaller rail-card budget, or 72 px artwork and two
   * caption lines in vertical rows, with renderMeta trailing the row. */
  density?: Density;
  heading?: string;
  count?: number;
  /** VIDEO-STUDIO-03 (K5): `eyebrow` draws the heading, and the day group labels, as a small uppercase tracked line. Default `default`. */
  headingStyle?: "default" | "eyebrow" | "section";
  /** Accessible name for the rail. Falls back to `heading`. */
  label?: string;
  emptyState?: { icon: string; text: string };
  emptyActionLabel?: string;
  emptyActionVariant?: EmptyStateActionVariant;
  onEmptyAction?: () => void;
  /** MEDIA-PLAYER-01: how much of the item was played, 0 to 1. A bar along
   * the tile's bottom edge; nothing is drawn for undefined, 0 or less. */
  getProgress?: (item: T) => number | undefined;
  /** MEDIA-PLAYER-01: a badge pinned to the tile's top-start corner (where a
   * copy lives: "Saved", "On this phone", "Not saved"). The caller passes a
   * kit `Badge`. */
  renderBadge?: (item: T) => ReactNode;
  /** MEDIA-PLAYER-01: a small label pinned to the tile's bottom-end corner
   * (a running time such as "18:42"). */
  renderMeta?: (item: T) => ReactNode;
  /** MEDIA-POLISH-01: `card` (the default) draws the shelf inside a bordered
   * section card; `plain` is a frameless row: the heading with an optional
   * See all link, then the tiles (the media apps' and News' rows). */
  variant?: "card" | "plain" | "filmstrip";
  /** MEDIA-POLISH-01: `horizontal` (the default) is the sideways rail;
   * `vertical` stacks the tiles as rows with the caption beside the picture
   * (Up next beside a player). */
  orientation?: "horizontal" | "vertical";
  /** Grid wraps the existing card-size budget, with two columns on phones.
   * Vertical orientation takes precedence over layout. */
  layout?: "rail" | "grid";
  /** Circle art is always square before clipping, including its current ring. */
  artShape?: "default" | "circle";
  /** Current/next-up state, independent of selection. */
  isHighlighted?: (item: T) => boolean;
  /** Optional leading track number for vertical rows. */
  renderIndex?: (item: T) => ReactNode;
  /** Row controls outside the artwork button. Schema shelves offer up to two. */
  renderActions?: (item: T) => ReactNode;
  /** Actions for rail and grid tiles, opened from a corner overflow menu. */
  renderMenu?: (item: T) => ReactNode;
  /** Icon buttons laid over the top start of the art, shown on hover or keyboard focus. A touch screen has the menu instead. */
  cardButtons?: (item: T) => ReactNode;
  /** Whether the item has any visible menu actions. */
  hasMenu?: (item: T) => boolean;
  /** MEDIA-POLISH-01: with no items, draw nothing at all (no heading, no
   * empty state): a row with nothing in it is simply absent. */
  hideWhenEmpty?: boolean;
  /** MEDIA-POLISH-01: a link beside the heading ("See all"). */
  seeAll?: { label: string; onSelect: () => void };
  /** MUSIC-KIT-01: `tight` draws the art with the 8 px `--media-card-radius` instead of the card radius; `soft` (PRO-LOOK-01) with the 18 px `--media-soft-radius`. Default `default`. */
  cardRadius?: "default" | "tight" | "card" | "soft";
  /** PRO-LOOK-KIT-01d: square, fixed-size tiles for image-led shelves. */
  tileSize?: "default" | "pro";
  /** Let a horizontal rail reach the container's right edge. */
  bleed?: boolean;
  /** MUSIC-KIT-01: a pressed tile shrinks to `--media-press-scale` (0.98). Not applied under reduced motion. Default off. */
  pressScale?: boolean;
  /** A rail numbers its tiles (1, 2, 3...) with a large outlined numeral beside each, for a top list. */
  ranked?: boolean;
  /** A tile lifts and grows under the pointer (none under reduced motion). */
  lift?: boolean;
  /** Wraps a rail or grid tile, for a card that opens over it. */
  wrapTile?: (item: T, tile: ReactElement) => ReactNode;
  /** MUSIC-KIT-01: draws a round Play button. On a rail or grid tile it slides up over the art's bottom-end corner on
   * hover or keyboard focus (never on touch screens, where the tile itself opens). In vertical rows that have
   * `renderIndex`, the number turns into a play icon on hover or focus. The button is a sibling of the tile's button,
   * never inside it. Absent, nothing is drawn. */
  onPlay?: (item: T) => void;
  /** MUSIC-KIT-01: the accessible name of the Play button, per item (for example "Play Lanterns"). Falls back to `getLabel`, then "Play". */
  getPlayLabel?: (item: T) => string;
  /** VIDEO-UI-05: day groups. Grid layout only (ignored elsewhere). Consecutive items with the same `getKey` form a group, in the
   * order given; each group opens with a left-aligned heading and is its own list, named
   * "<shelf name>, <label>". `label(key, count)` is the heading ("Today, 5 clips"). Absent: one ungrouped grid. */
  groupBy?: { getKey: (item: T) => string; label: (key: string, count: number) => string };
  /** VIDEO-UI-05: draws the kit `CardSizeSlider` above a grid layout and sets the tile size through the shared
   * `--maipai-card-size`. The caller holds the size (`useCardSize`). A phone keeps two columns and hides the slider. */
  sizeControl?: { size: number; onChange: (next: number) => void; label?: string };
  toolbar?: "inline";
  trailingAction?: { label: string; icon: string; onSelect: () => void };
  trailingActionMax?: number;
  toolbarStart?: ReactNode;
  toolbarEnd?: ReactNode;
  selectLabel?: string;
  selectOnClick?: () => void;
  batchBar?: ReactNode;
  sortControl?: ReactNode;
  filterControls?: ReactNode;
  /** VIDEO-UI-05: a heart toggle pinned to each tile's top-end corner, a sibling of the tile's button. `isOn` draws it filled
   * and sets `aria-pressed`; `label` is the accessible name, per item ("Favorite Sunset over the bay"). */
  favorite?: { isOn: (item: T) => boolean; onToggle: (item: T) => void; label: (item: T) => string };
  /** ADULT-LOCK-01: marks an item as locked. Every locked item is dropped before anything else is read from it (no key, label,
   * caption or picture) and the whole shelf shows ONE identical lock tile after the open items, whatever their number. Pressing
   * the tile opens the page's passcode dialog (`AdultLockProvider`) or calls `onUnlock`. Absent: nothing is locked. */
  isLocked?: (item: T) => boolean;
  /** ADULT-LOCK-01: true for a locked item that is still being made; the one tile then shows a spinner. */
  isMaking?: (item: T) => boolean;
  onUnlock?: () => void;
  /** MEDIA-PARITY-02: tiles can be reordered. Each gets a drag handle under it (a pointer drag with a drop line, or the arrow keys),
   * and a quiet Reorder button above the shelf turns on Move up and Move down buttons. `onReorder` gets the complete new key
   * order and a `revert`; the shelf shows the new order at once. Needs `getLabel` or `getReorderLabel` for the buttons' names. Absent: no handles. */
  reorder?: ReorderConfig;
  /** A hover loop for a tile: the resolved address of a short silent mp4, per item. On a pointer screen it starts after a short hover
   * (about 300 ms) or on keyboard focus, muted and inline, over the still, and rewinds and stops on leave or blur. It never plays on a
   * touch screen or under reduced motion, and a failed or refused play leaves the still. Absent for an item: the tile is drawn as before. */
  getLoop?: (item: T) => string | undefined;
  /** MEDIA-PARITY-02: the item's name in the reorder buttons ("Drag Lanterns to reorder"). Falls back to `getLabel`, then "item". */
  getReorderLabel?: (item: T) => string;
  /** K5: what a tile's `SafeImage` shows when its picture is empty or broken: `generated` is a textless generated cover seeded by
   * `getArtSeed` (default: the item's key), `icon` is the kind icon (an unknown artist or album). A function picks per item. Reaches every
   * `SafeImage` that `renderItem` returns, unless that image sets the prop itself. Absent: tiles are drawn as before. */
  fallbackArt?: SafeImageFallbackArt | ((item: T) => SafeImageFallbackArt | undefined);
  /** K5: the seed of a tile's generated cover. Default: `getKey`. */
  getArtSeed?: (item: T) => string;
  /** K5: every tile's `SafeImage` shows a pulsing skeleton until its picture loads. */
  loadingSkeleton?: boolean;
  loading?: boolean;
  title_position?: "overlay" | "below";
}

type ArtProps = { fallbackArt?: SafeImageFallbackArt; artSeed?: string; loadingSkeleton?: boolean };

/** Hands the shelf's art props to every `SafeImage` in a tile's media; a prop the image already sets is kept. */
function withArtProps(node: ReactNode, art: ArtProps): ReactNode {
  if (art.fallbackArt === undefined && !art.loadingSkeleton) return node;
  const walk = (child: ReactNode): ReactNode => {
    if (!isValidElement(child)) return child;
    const props = child.props as Record<string, unknown> & { children?: ReactNode };
    if (child.type === SafeImage) {
      const extra: ArtProps = {};
      if (props.fallbackArt === undefined && art.fallbackArt !== undefined) { extra.fallbackArt = art.fallbackArt; if (props.artSeed === undefined) extra.artSeed = art.artSeed; }
      if (props.loadingSkeleton === undefined && art.loadingSkeleton) extra.loadingSkeleton = true;
      return cloneElement(child as ReactElement<ArtProps>, extra);
    }
    if (props.children === undefined) return child;
    return cloneElement(child as ReactElement<{ children?: ReactNode }>, undefined, Children.map(props.children, walk));
  };
  return Children.map(node, walk);
}

function clampProgress(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value) || value <= 0) return 0;
  return Math.min(1, value);
}

// docs/UI.md names MediaShelf as a kit primitive, and docs/BACKLOG.md
// names the failure it exists to prevent: legacy shipped separate
// VideosRail, MusicRail, PodcastRail and NewsLayout components for what
// should be one shared component. This is that one component - a
// horizontally scrolling rail of media tiles, content-agnostic, sized by
// the kit's density budget (@/kit/responsive) rather than by its caller.
//
// The far surface's remote-arrow-key reachability (step 7, "every node
// renders its far profile") lives entirely in Card.tsx now, not here:
// every tile below is a Card, so it inherits Card's own `useFocusable`
// registration and focus ring for free the moment Card added them - a
// tile drawn any other way would be invisible to Norigin's spatial map
// (a plain, unregistered DOM button is not, however focusable it looks
// to a keyboard).
export function MediaShelf<T>({
  items: allItems,
  getKey,
  renderItem,
  renderCaption,
  aspect = "wide",
  look = "default",
  onSelect,
  isSelectable,
  getLabel,
  isSelected,
  density = "default",
  heading,
  count,
  headingStyle = "default",
  tileSize = "default",
  bleed = false,
  label,
  emptyState,
  emptyActionLabel,
  emptyActionVariant,
  onEmptyAction,
  getProgress,
  renderBadge,
  renderMeta,
  variant = "card",
  orientation = "horizontal",
  layout = "rail",
  artShape = "default",
  isHighlighted,
  renderIndex,
  renderActions,
  renderMenu,
  cardButtons,
  hasMenu,
  hideWhenEmpty = false,
  seeAll,
  cardRadius = "default",
  pressScale = false,
  ranked = false,
  lift = false,
  wrapTile,
  onPlay,
  getPlayLabel,
  groupBy,
  sizeControl,
  toolbar,
  trailingAction,
  trailingActionMax = 6,
  toolbarStart,
  toolbarEnd,
  selectLabel,
  selectOnClick,
  batchBar,
  sortControl,
  filterControls,
  favorite,
  isLocked,
  isMaking,
  onUnlock,
  reorder: reorderConfig,
  getReorderLabel,
  getLoop,
  fallbackArt,
  getArtSeed,
  loadingSkeleton,
  loading = false,
  title_position = "below",
  error = false,
  onErrorRetry,
}: MediaShelfProps<T>) {
  const safeItems = Array.isArray(allItems) ? allItems : [];
  const collapsed = isLocked ? collapseLocked(safeItems, isLocked, isMaking) : { open: safeItems, hasLocked: false, making: false };
  const { hasLocked, making } = collapsed;
  const reorder = useReorder(collapsed.open, getKey, reorderConfig, orientation === "vertical" ? "y" : "x");
  const items = reorder.items;
  const inserted = useInsertedKeys(items.map((item) => String(getKey(item))));
  const reorderName = (item: T) => getReorderLabel?.(item) ?? getLabel?.(item) ?? i18n._({ id: "ui.item", message: "item" });
  // The handle and the Move buttons under (or, in rows, beside) a tile; nothing when reordering is off.
  const reorderControls = (item: T, i: number) => (reorder.enabled ? (
    <div data-slot="media-shelf-reorder" className="flex items-center justify-center gap-1">{reorder.handle(i, reorderName(item))}{reorder.moveButtons(i, reorderName(item))}</div>
  ) : null);
  const name = label ?? heading;
  // One identical tile for any number of locked items, in the shelf's own media box (a row in vertical lists).
  const lockTile = (shape: "fill" | "row") => <LockTile shape={shape} making={making} onUnlock={onUnlock} />;
  const { far } = useSurface();
  if (loading) return <ShelfSkeleton />;
  if (error) return <ErrorState title={i18n._({ id: "ui.This shelf did not load. Try again.", message: "This shelf did not load. Try again." })} retrying={false} layout="inline" onRetry={onErrorRetry} retryLabel={i18n._({ id: "ui.Try again", message: "Try again" })} />;
  // The tile's media with the shelf's art props handed to its pictures.
  const mediaOf = (item: T) => {
    const kind = typeof fallbackArt === "function" ? fallbackArt(item) : fallbackArt;
    return withArtProps(renderItem(item), { fallbackArt: kind, artSeed: kind === "generated" ? (getArtSeed?.(item) ?? getKey(item)) : undefined, loadingSkeleton });
  };
  // A plain shelf is a section of the page with its own heading row; a card shelf is the kit Section card.
  const Frame = variant === "plain" || variant === "filmstrip" ? PlainShelfFrame : CardShelfFrame;
  const circle = artShape === "circle";
  const tight = cardRadius === "tight";
  const soft = cardRadius === "soft";
  const proTiles = tileSize === "pro" && orientation === "horizontal" && layout === "rail";
  const artClasses = cn(
    "relative w-full overflow-hidden bg-[var(--muted)]",
    circle ? ["aspect-square rounded-full", orientation === "vertical" ? "" : "mx-auto w-[var(--media-artist-size)] max-w-full"] : [layout === "grid" ? "rounded-[var(--media-card-radius)]" : tight ? "rounded-[var(--media-card-radius)]" : soft ? "rounded-[var(--media-soft-radius)]" : cardRadius === "card" || proTiles ? "rounded-[var(--radius-card)]" : "rounded-[var(--radius)]", variant === "filmstrip" || proTiles ? "aspect-square" : ASPECT_CLASSES[aspect]],
  );
  // The Card surface has its own radius; a tight tile clips to the same 8 px so the art and its frame agree.
  const tileClasses = cn(tight && !circle && "rounded-[var(--media-card-radius)]", soft && !circle && "rounded-[var(--media-soft-radius)]", cardRadius === "card" && !circle && "rounded-[var(--radius-card)]", proTiles && "rounded-[var(--radius-card)]", layout === "grid" && !circle && "rounded-[var(--media-card-radius)]", "motion-safe:transition-transform motion-safe:duration-[var(--press-duration)] hover:motion-safe:scale-[var(--hover-scale)] active:motion-safe:scale-[var(--press-scale-large)]", pressScale && PRESS_CLASSES);
  const playName = (item: T) => getPlayLabel?.(item) ?? getLabel?.(item) ?? i18n._({ id: "ui.Play", message: "Play" });
  const currentClasses = "ring-2 ring-[var(--media-current-ring)] ring-offset-2 ring-offset-background";
  // Use the existing card budgets, overriding only the phone count. The
  // plain budget fits three/four whole cards instead of peeking the next.
  const gridColumns = circle
    ? "grid-cols-[repeat(auto-fill,minmax(var(--media-artist-size),1fr))]"
    : layout === "grid" ? "grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(var(--maipai-card-size,180px),1fr))]"
    : density === "compact" ? "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6"
    : variant === "plain" || variant === "filmstrip" ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4" : cn(GRID_COLUMNS[density], "grid-cols-2");

  if (items.length === 0 && !hasLocked && hideWhenEmpty) return null;

  if (items.length === 0 && !hasLocked && emptyState) {
    return (
      <Frame heading={heading} headingStyle={headingStyle} seeAll={seeAll}>
        <EmptyState icon={emptyState.icon} text={emptyState.text} actionLabel={emptyActionLabel} actionVariant={emptyActionVariant} onAction={onEmptyAction} />
      </Frame>
    );
  }

  if (orientation === "vertical") {
    return (
      <Frame heading={heading} headingStyle={headingStyle} seeAll={seeAll}>
        {reorder.toggle}
        <ul ref={reorder.containerRef as RefObject<HTMLUListElement>} aria-label={name} className="flex min-w-0 list-none flex-col gap-3 p-0" data-slot="media-shelf" data-orientation="vertical" data-density={density}>
          {items.map((item, i) => {
            const media = mediaOf(item);
            return (
            <li
              key={getKey(item)}
              aria-current={isHighlighted?.(item) ? "true" : undefined}
              {...reorder.itemProps(i)}
              className={cn("group/row flex min-w-0 items-start gap-3", density === "compact" && "items-center", reorder.itemProps(i).className, inserted.has(getKey(item)) && "motion-list")}
            >
              {reorder.enabled ? <span className="flex shrink-0 items-center self-center">{reorder.handle(i, reorderName(item))}</span> : null}
              {renderIndex ? (
                <span data-slot="media-shelf-index" className="group/index relative w-6 shrink-0 text-right text-sm tabular-nums text-muted-foreground">
                  {onPlay ? (
                    <>
                      <span aria-hidden className="transition-opacity group-hover/row:opacity-0 group-focus-within/index:opacity-0">{renderIndex(item)}</span>
                      <button
                        type="button"
                        aria-label={playName(item)}
                        data-slot="media-shelf-index-play"
                        onClick={() => onPlay(item)}
                        className={cn("absolute inset-0 flex items-center justify-end text-foreground opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100", FOCUS_RING)}
                      >
                        <PlayGlyph className="size-4" />
                      </button>
                    </>
                  ) : renderIndex(item)}
                </span>
              ) : null}
              <Card
                onSelect={onSelect && (isSelectable?.(item) ?? true) ? () => onSelect(item) : undefined}
                label={getLabel?.(item)}
                selected={isSelected?.(item)}
                far={far}
                className={cn(
                  "w-2/5 max-w-40 shrink-0 border-0 bg-transparent",
                  density === "compact" && "w-[72px]",
                  tileClasses,
                  circle && "rounded-full",
                  isSelected?.(item) && "shadow-[inset_0_0_0_2px_var(--primary),inset_0_0_0_4px_var(--on-media)]",
                  isHighlighted?.(item) && currentClasses,
                )}
              >
                <div className={cn(artClasses, density === "compact" && !circle && "rounded-[var(--media-compact-radius)]")}>
                  <TileArtwork media={media} look={look} />
                  {renderCaption && title_position === "overlay" ? <div data-slot="media-shelf-caption" data-position="overlay" className="absolute inset-x-2 bottom-2 z-10 rounded-md bg-[var(--art-scrim-strong)] p-2 text-sm text-[var(--art-foreground)]">{renderCaption(item)}</div> : null}
                  <MediaTileOverlay
                    progress={clampProgress(getProgress?.(item))}
                    badge={renderBadge?.(item)}
                    meta={density === "compact" ? undefined : renderMeta?.(item)}
                    label={variant === "plain" && !renderCaption && !renderActions && hasArtTile(media) ? getLabel?.(item) : undefined}
                    hasSafeImageLabel={hasSafeImageTileLabel(media)}
                    loop={getLoop?.(item)}
                  />
                </div>
              </Card>
              {renderCaption || renderActions ? (
                <div className="min-w-0 flex-1 text-sm text-[var(--foreground)]">
                  {renderCaption ? <div className={density === "compact" ? "line-clamp-2" : undefined}>{renderCaption(item)}</div> : null}
                  {renderActions ? <div data-slot="media-shelf-row-actions" className="mt-2 flex flex-wrap items-center gap-2">{renderActions(item)}</div> : null}
                </div>
              ) : null}
              {density === "compact" && renderMeta ? (
                <span data-slot="media-shelf-duration" className="shrink-0 text-sm tabular-nums text-muted-foreground">{renderMeta(item)}</span>
              ) : null}
              {reorder.enabled ? <span className="flex shrink-0 items-center self-center">{reorder.moveButtons(i, reorderName(item))}</span> : null}
            </li>
            );
          })}
          {hasLocked ? <li key="locked" data-slot="media-shelf-locked" className="flex min-w-0">{lockTile("row")}</li> : null}
        </ul>
      </Frame>
    );
  }

  const lockLi = (
    <li
      key="locked"
      data-slot="media-shelf-locked"
      className={cn("flex flex-col gap-2", layout === "grid" ? "min-w-0" : ["shrink-0 snap-start", circle ? "w-[var(--media-artist-size)]" : variant === "plain" ? (density === "compact" ? PLAIN_ITEM_WIDTH_COMPACT : PLAIN_ITEM_WIDTH) : SHELF_ITEM_WIDTH[density]])}
    >
      <div className={cn(artClasses, "bg-transparent")}>{lockTile("fill")}</div>
    </li>
  );

  // One tile list: the whole shelf, or one day's group. Grids wrap in place;
  // rails go through ShelfScroller, which draws the scroll arrows on overflow.
  const renderList = (listItems: readonly T[], listName: string | undefined, withLock = false) => {
    const list = (
    <ul
      ref={reorder.containerRef as RefObject<HTMLUListElement>}
      data-slot="media-shelf"
      data-variant={variant}
      data-layout={layout}
      aria-label={listName}
      // A scrollable region has to be reachable by keyboard (WCAG 2.2
      // AA, 2.1.1). When the tiles are buttons, tabbing through them
      // scrolls the rail already; when they are not, the rail itself
      // is the only thing left to focus, so it takes the tab stop.
      tabIndex={items.some((item) => onSelect && (isSelectable?.(item) ?? true)) || layout === "grid" ? undefined : 0}
      // The padding is not decoration: `overflow-x-auto` computes
      // `overflow-y` to `auto` too, so the rail clips on both axes, and
      // a tile's focus ring (2px ring, 2px offset) would be shaved off
      // at the top edge and on the leading tile without room to draw
      // in. Found in a code review, 2026-09-05. The same underlying
      // quirk collapsed this `<ul>`'s OWN height to zero for a
      // different flex item elsewhere (HomePage.tsx's `WhoIsHere`,
      // fixed 2026-09-13 with `min-h-16 shrink-0`) - unverified here
      // whether this rail needs the same treatment where it's mounted
      // inside a `flex-col` ancestor (a schema page's `media_shelf`
      // node, via NodeRenderer.tsx); `scripts/screenshot.ts`'s
      // `clippedStrips` check (added the same commit as that fix)
      // covers every `.overflow-x-auto` element on every captured
      // route, this one included, so a real instance would be caught
      // there rather than fixed blind here.
      className={cn(
        layout === "grid"
          ? ["grid min-w-0 list-none gap-3 p-1.5", gridColumns]
          : ["flex min-w-0 list-none snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden p-1.5", lift && "py-5", proTiles && "gap-3", bleed && "-mr-4 pr-4", proTiles && "-mr-4 pr-4", "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden"],
        FOCUS_RING,
      )}
    >
      {listItems.map((item) => {
        const media = mediaOf(item);
        return (
        <li
          key={getKey(item)}
          aria-current={isHighlighted?.(item) ? "true" : undefined}
          {...reorder.itemProps(items.indexOf(item))}
          className={cn(reorder.itemProps(items.indexOf(item)).className, inserted.has(getKey(item)) && "motion-list", "group/tiles relative flex flex-col gap-2", lift && "hover:z-10", ranked && layout === "rail" && "pl-12", circle && "items-center text-center", layout === "grid" ? "min-w-0 [content-visibility:auto] [contain-intrinsic-size:auto_96px]" : ["shrink-0 snap-start", variant === "filmstrip" ? "w-16" : proTiles ? "w-[156px] md:w-[176px]" : circle ? "w-[var(--media-artist-size)]" : variant === "plain" ? (density === "compact" ? PLAIN_ITEM_WIDTH_COMPACT : PLAIN_ITEM_WIDTH) : SHELF_ITEM_WIDTH[density]])}
        >
          {ranked && layout === "rail" ? <span aria-hidden data-slot="media-shelf-rank" className="pointer-events-none absolute bottom-12 left-0 w-12 text-right text-7xl leading-none font-black tabular-nums text-transparent [-webkit-text-stroke:2px_var(--muted-foreground)]">{items.indexOf(item) + 1}</span> : null}
          {((tile: ReactElement) => wrapTile ? wrapTile(item, tile) : tile)(
          <TileFrame
            onPlay={onPlay ? () => onPlay(item) : undefined}
            playLabel={playName(item)}
            favorite={favorite ? { on: favorite.isOn(item), label: favorite.label(item), onToggle: () => favorite.onToggle(item) } : undefined}
            buttons={cardButtons?.(item)}
          >
          <Card
            onSelect={onSelect && (isSelectable?.(item) ?? true) ? () => onSelect(item) : undefined}
            label={getLabel?.(item)}
            selected={isSelected?.(item)}
            far={far}
            className={cn(
              "border-0 bg-transparent",
              tileClasses,
              lift && "hover:motion-safe:scale-[1.08] hover:shadow-[var(--elev-3-shadow)]",
              circle && "rounded-full",
              // The tile's own selected state. Card draws selection as
              // a border color, which a borderless artwork tile zeroes
              // out, so a selected tile was pixel-identical to every
              // other one (code review, 2026-09-05). Two things this
              // had to learn from actually looking at it in a browser:
              // the ring goes on the Card, not on the artwork box
              // inside it, or Card's own `overflow-hidden` clips it
              // away entirely; and it needs the offset, because a cyan
              // ring drawn flush against cyan artwork is invisible.
              isSelected?.(item) && "shadow-[inset_0_0_0_2px_var(--primary),inset_0_0_0_4px_var(--on-media)]",
              isHighlighted?.(item) && currentClasses,
            )}
          >
            <div className={artClasses}>
              <TileArtwork media={media} look={look} />
              {renderCaption && title_position === "overlay" ? <div data-slot="media-shelf-caption" data-position="overlay" className="absolute inset-x-2 bottom-2 z-10 rounded-md bg-[var(--art-scrim-strong)] p-2 text-sm text-[var(--art-foreground)]">{renderCaption(item)}</div> : null}
              <MediaTileOverlay
                progress={clampProgress(getProgress?.(item))}
                badge={renderBadge?.(item)}
                meta={renderMeta?.(item)}
                label={variant === "plain" && !renderCaption && hasArtTile(media) ? getLabel?.(item) : undefined}
                hasSafeImageLabel={hasSafeImageTileLabel(media)}
                loop={getLoop?.(item)}
              />
            </div>
          </Card>
          </TileFrame>
          )}
          {renderMenu && (hasMenu?.(item) ?? true) && Children.count(renderMenu(item)) > 0 ? <div data-slot="media-shelf-tile-menu" className="absolute right-2 top-2 z-10">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label={i18n._({ id: "ui.More actions for {name}", message: "More actions for {name}", values: { name: getLabel?.(item) ?? i18n._({ id: "ui.item", message: "item" }) } })} data-slot="media-shelf-tile-menu-trigger" className={cn("flex size-8 items-center justify-center rounded-full border border-[var(--on-media)]/40 bg-[var(--on-media)]/85 text-[var(--foreground)] shadow-lg backdrop-blur-[var(--glass-blur)] transition-opacity", HIT_FLOOR, FOCUS_RING, "opacity-100 pointer-coarse:opacity-100 pointer-fine:group-hover/tiles:opacity-100 pointer-fine:focus-visible:opacity-100")} onClick={(event) => event.stopPropagation()}>
                  <span aria-hidden="true" className="text-xl leading-none">⋮</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">{renderMenu(item)}</DropdownMenuContent>
            </DropdownMenu>
          </div> : null}
          {renderCaption && variant !== "filmstrip" && title_position === "below" ? (
            // Outside the Card, not inside it: a caption is flow
            // content, which is invalid inside a button, and a caption
            // that holds its own control (a channel link, an overflow
            // menu) would be keyboard-unreachable nested in one. Same
            // rule List.renderAction follows.
            <div data-slot="media-shelf-caption" data-position="below" className={cn("px-1 text-sm text-[var(--foreground)]", circle && "w-full")}>{renderCaption(item)}</div>
          ) : null}
          {reorderControls(item, items.indexOf(item))}
        </li>
        );
      })}
      {layout === "grid" && trailingAction && listItems.length < trailingActionMax ? <li className="min-w-0" data-slot="media-shelf-trailing-action"><button type="button" onClick={trailingAction.onSelect} className={cn("flex w-full flex-col items-center justify-center gap-2 border border-dashed border-[var(--border-strong)] bg-transparent text-[var(--foreground)]", ASPECT_CLASSES[aspect], "rounded-[var(--media-card-radius)]", FOCUS_RING)}><span className="flex size-10 items-center justify-center rounded-full bg-muted"><TrailingIcon aria-hidden className="size-5" /></span><span>{trailingAction.label}</span></button></li> : null}
      {withLock ? lockLi : null}
    </ul>
    );
    return layout === "grid" ? list : <ShelfScroller>{list}</ShelfScroller>;
  };

  // Day groups keep the lock out of every day (its day is not known): its own list after the groups.
  const renderLockOnly = (listName: string | undefined) => renderList([], listName, true);

  // Day groups and the size slider are for the grid layout; a rail ignores both.
  const grouped = layout === "grid" && groupBy !== undefined;
  const sized = layout === "grid" && sizeControl !== undefined;
  const TrailingIcon = trailingAction ? getIcon(trailingAction.icon) : getIcon("plus");
  const toolbarContent = <>{batchBar ?? (selectOnClick ? <SelectModeToggle label={selectLabel ?? i18n._({ id: "ui.Select", message: "Select" })} onClick={selectOnClick} icon /> : null)}{filterControls ?? toolbarStart}<span className="flex-1" />{sortControl ?? toolbarEnd}</>;
  const inlineToolbar = toolbar === "inline" && layout === "grid";
  let content: ReactNode;
  if (grouped) {
    const runs: { key: string; items: T[] }[] = [];
    for (const item of items) {
      const key = groupBy.getKey(item);
      const last = runs[runs.length - 1];
      if (last && last.key === key) last.items.push(item);
      else runs.push({ key, items: [item] });
    }
    content = (
      <div className="flex min-w-0 flex-col gap-4" data-slot="media-shelf-groups">
        {runs.map((run) => {
          const text = groupBy.label(run.key, run.items.length);
          return (
            <section key={run.key} role="separator" aria-label={text} className="flex min-w-0 flex-col gap-2" data-slot="media-shelf-group">
              {headingStyle === "eyebrow" ? <h3 data-slot="media-shelf-group-heading" className={eyebrow}>{text}</h3> : <div data-slot="media-shelf-group-heading" className="flex items-baseline gap-2"><span className="text-[length:var(--font-size-section)] font-semibold">{text.slice(0, text.lastIndexOf(","))}</span><span className="text-[length:var(--font-size-supporting)] text-[var(--foreground-3)]">{text.slice(text.lastIndexOf(",") + 1).trim()}</span></div>}
              {renderList(run.items, name ? i18n._({ id: "ui.{name}, {text}", message: "{name}, {text}", values: { name, text } }) : text)}
            </section>
          );
        })}
        {hasLocked ? renderLockOnly(name) : null}
      </div>
    );
  } else {
    content = renderList(items, name, hasLocked);
  }

  return (
      <Frame heading={variant === "filmstrip" && heading ? `${heading} (${count ?? items.length})` : heading} headingStyle={headingStyle} seeAll={seeAll}>
      {variant !== "filmstrip" ? reorder.toggle : null}
      {sized ? (
        <div className="flex min-w-0 flex-col gap-3" style={cardSizeStyle(sizeControl.size)} data-slot="media-shelf-sized">
          {inlineToolbar ? <div data-slot="media-shelf-toolbar" className="flex min-h-[var(--ctl)] flex-wrap items-center gap-2 px-1.5" dir="auto">
            {toolbarContent}
            <div className="hidden w-24 items-center sm:flex"><CardSizeSlider width="toolbar" size={sizeControl.size} onChange={sizeControl.onChange} label={sizeControl.label} /></div>
          </div> : <div className="hidden justify-end px-1.5 sm:flex" data-slot="media-shelf-size-control"><CardSizeSlider size={sizeControl.size} onChange={sizeControl.onChange} label={sizeControl.label} /></div>}
          {content}
        </div>
      ) : inlineToolbar ? <div className="flex min-w-0 flex-col gap-3">{items.length > 0 ? <div data-slot="media-shelf-toolbar" className="flex min-h-[var(--ctl)] flex-wrap items-center gap-2 px-1.5" dir="auto">{toolbarContent}</div> : null}{content}</div> : content}
    </Frame>
  );
}

const ShelfArrowLeft = getIcon("chevron-left");
const ShelfArrowRight = getIcon("chevron-right");

// A rail's arrows and arrow-key focus. The arrows only exist while the rail
// actually overflows, and hide until the shelf is hovered or an arrow keeps
// keyboard focus (pointer-fine screens only).
function ShelfScroller({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState({ canPrev: false, canNext: false, overflow: false });

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const rail = element.querySelector<HTMLElement>("[data-slot=media-shelf]");
    if (!rail) return;
    let observer: ResizeObserver | undefined;
    const update = () => {
      const canPrev = rail.scrollLeft > 1;
      const canNext = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 1;
      const overflow = rail.scrollWidth > rail.clientWidth + 1;
      setState((prev) => (prev.canPrev === canPrev && prev.canNext === canNext && prev.overflow === overflow ? prev : { canPrev, canNext, overflow }));
    };
    update();
    rail.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(update);
      observer.observe(rail);
    }
    return () => {
      rail.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, []);

  const scroll = (dir: 1 | -1) => {
    const rail = host.current?.querySelector<HTMLElement>("[data-slot=media-shelf]");
    if (!rail) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    rail.scrollBy({ left: dir * Math.round(rail.clientWidth * 0.85), behavior: reduced ? "auto" : "smooth" });
  };

  // Arrow keys move focus to the neighbouring tile's first control, the way
  // a native listbox roves; the tile scrolls itself into view afterwards.
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const target = event.target as HTMLElement;
    const tag = target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const li = target.closest<HTMLElement>("li");
    if (!li || li.parentElement?.getAttribute("data-slot") !== "media-shelf") return;
    const sibling = event.key === "ArrowRight" ? li.nextElementSibling : li.previousElementSibling;
    if (!(sibling instanceof HTMLLIElement)) return;
    const focusable = sibling.querySelector<HTMLElement>("button, a[href], [tabindex]:not([tabindex='-1'])");
    if (!focusable) return;
    event.preventDefault();
    focusable.focus();
    focusable.scrollIntoView?.({ inline: "nearest", block: "nearest" });
  };

  const arrowClasses = cn(
    "hidden pointer-fine:flex items-center justify-center size-9 rounded-full border border-border/40 bg-[var(--surface-glass)] text-foreground shadow-lg backdrop-blur-[var(--glass-blur)]",
    "z-10 opacity-0 transition-opacity pointer-fine:group-hover/shelf:opacity-100 focus-visible:opacity-100",
    "disabled:pointer-events-none disabled:opacity-0 pointer-fine:group-hover/shelf:disabled:opacity-0",
    HIT_FLOOR, FOCUS_RING,
  );

  return (
    // Key events bubble up from the tile controls inside; the wrapper itself is not interactive.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div ref={host} className="group/shelf relative min-w-0" onKeyDown={onKeyDown}>
      {children}
      {state.overflow ? (
        <>
          <button type="button" aria-label={i18n._({ id: "ui.Scroll left", message: "Scroll left" })} disabled={!state.canPrev} onClick={() => scroll(-1)} className={cn(arrowClasses, "absolute top-1/2 -translate-y-1/2 left-1")}>
            <ShelfArrowLeft aria-hidden className="size-5" />
          </button>
          <button type="button" aria-label={i18n._({ id: "ui.Scroll right", message: "Scroll right" })} disabled={!state.canNext} onClick={() => scroll(1)} className={cn(arrowClasses, "absolute top-1/2 -translate-y-1/2 right-1")}>
            <ShelfArrowRight aria-hidden className="size-5" />
          </button>
        </>
      ) : null}
    </div>
  );
}

function TileArtwork({ media, look }: { media: ReactNode; look: "default" | "backdrop" }) {
  if (look !== "backdrop") return <>{media}</>;
  const image = findTileImage(media);
  if (!image?.src) return <>{media}</>;
  return (
    <>
      <img src={image.src} alt="" aria-hidden="true" data-slot="media-tile-backdrop" className="pointer-events-none absolute inset-0 size-full scale-110 object-cover opacity-60 blur-xl" />
      {image.safe
        ? <SafeImage {...(image.props as ComponentProps<typeof SafeImage>)} className={cn(image.props.className, "relative z-0 object-contain motion-safe:transition-transform motion-safe:duration-[var(--motion-pill)] motion-safe:ease-[var(--press-ease)] group-hover/tile:scale-[1.03] group-focus-within/tile:scale-[1.03]")} />
        : <img {...(image.props as ImgHTMLAttributes<HTMLImageElement>)} src={image.src} alt={image.props.alt ?? ""} className={cn(image.props.className, "relative z-0 object-contain motion-safe:transition-transform motion-safe:duration-[var(--motion-pill)] motion-safe:ease-[var(--press-ease)] group-hover/tile:scale-[1.03] group-focus-within/tile:scale-[1.03]")} />}
    </>
  );
}

type TileImageProps = { src?: string; alt?: string; className?: string } & Record<string, unknown>;

function findTileImage(node: ReactNode): { src: string; safe: boolean; props: TileImageProps } | undefined {
  if (!isValidElement(node)) return undefined;
  if (node.type === "img") {
    const props = node.props as TileImageProps;
    return typeof props.src === "string" ? { src: props.src, safe: false, props } : undefined;
  }
  if (node.type === SafeImage) {
    const props = node.props as TileImageProps;
    return typeof props.src === "string" ? { src: props.src, safe: true, props } : undefined;
  }
  return findTileImage((node.props as { children?: ReactNode }).children);
}

const PRESS_CLASSES = "motion-safe:transition-[transform,opacity] motion-safe:active:scale-[var(--media-press-scale)]";

const PlayGlyph = getIcon("play");
const HeartGlyph = getIcon("heart");

/** The tile and, when the shelf has `onPlay` or `favorite`, its Play button and heart as siblings (a button inside a button is invalid). */
function TileFrame({ onPlay, playLabel, favorite, buttons, children }: { onPlay?: () => void; playLabel: string; favorite?: { on: boolean; label: string; onToggle: () => void }; buttons?: ReactNode; children: ReactNode }) {
  const pops = useLikePop(favorite?.on ?? false);
  if (!onPlay && !favorite && !buttons) return <>{children}</>;
  return (
    <div className="group/tile relative" data-slot="media-tile">
      {children}
      {buttons ? (
        <div data-slot="media-tile-buttons" className="absolute start-2 top-2 flex gap-1 opacity-0 transition-opacity group-hover/tile:opacity-100 focus-within:opacity-100 motion-reduce:transition-none [@media(hover:none)]:hidden">{buttons}</div>
      ) : null}
      {favorite ? (
        <button
          type="button"
          aria-label={favorite.label}
          aria-pressed={favorite.on}
          data-slot="media-tile-favorite"
          onClick={() => { if (!favorite.on) likeHaptic(); favorite.onToggle(); }}
          className={cn(
            "absolute end-2 top-2 flex size-9 items-center justify-center rounded-full bg-[var(--art-overlay)] text-[var(--art-foreground)]",
            "before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-['']",
            "motion-safe:transition-transform motion-safe:active:scale-90",
            FOCUS_RING,
          )}
        >
          <HeartGlyph key={pops} aria-hidden className={cn("size-5", favorite.on && "fill-current", favorite.on && pops > 0 && LIKE_POP_CLASS)} />
        </button>
      ) : null}
      {onPlay ? (
        <button
          type="button"
          aria-label={playLabel}
          data-slot="media-tile-play"
          onClick={onPlay}
          className={cn(
            "absolute end-2 bottom-2 flex size-[var(--media-play-size)] items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md",
            "translate-y-2 opacity-0 group-hover/tile:translate-y-0 group-hover/tile:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100",
            "motion-safe:transition-[transform,opacity] motion-safe:duration-200 [@media(hover:none)]:hidden",
            FOCUS_RING,
          )}
        >
          <PlayGlyph aria-hidden className="size-5" />
        </button>
      ) : null}
    </div>
  );
}

// The frameless row's tile widths, the approved media mockup's (docs/design/assets/media-apps-2026-10-17 in Home): most of
// a tile on a phone so the next one peeks, about three and a quarter from 640, about four and a third from 1280.
const PLAIN_ITEM_WIDTH = "w-[72%] sm:w-[calc((100%-36px)/3.2)] xl:w-[calc((100%-48px)/4.3)]";
// `density: "compact"` on a frameless row (MUSIC-TILES-01): the same peek, with smaller tiles, for a home screen whose rows are
// many and short: a bit over two on a phone, about four and a fifth from 640, about six and a third from 1280.
const PLAIN_ITEM_WIDTH_COMPACT = "w-[140px] sm:w-[calc((100%-48px)/4.2)] xl:w-[calc((100%-72px)/6.3)]";

interface ShelfFrameProps {
  heading?: string;
  headingStyle?: "default" | "eyebrow" | "section";
  seeAll?: { label: string; onSelect: () => void };
  children: ReactNode;
}

/** The default frame: the kit Section card. A card shelf has no See all link. */
function CardShelfFrame({ heading, headingStyle, seeAll, children }: ShelfFrameProps) {
  const Chevron = getIcon("chevron-right");
  if (headingStyle === "section" && (heading || seeAll)) return <Section><div className="flex items-center justify-between gap-3">{heading ? <h2 className="text-lg md:text-xl font-semibold tracking-tight text-foreground">{heading}</h2> : <span />}{seeAll ? <Button variant="ghost" size="sm" onClick={seeAll.onSelect} className="text-sm font-normal text-muted-foreground">{seeAll.label}<Chevron aria-hidden className="ms-1 size-4" /></Button> : null}</div>{children}</Section>;
  if (headingStyle === "eyebrow" && heading) return <Section><h2 className={eyebrow}>{heading}</h2>{children}</Section>;
  return <Section heading={heading}>{children}</Section>;
}

/** A plain shelf's frame: no card, the heading on the start side and the See all link on the end side. */
function PlainShelfFrame({ heading, headingStyle, seeAll, children }: ShelfFrameProps) {
  const Chevron = getIcon("chevron-right");
  return (
    <section className="flex min-w-0 flex-col gap-2" data-slot="media-shelf-plain">
      {heading || seeAll ? (
        <div className="flex items-center justify-between gap-3">
          {heading ? <h2 className={headingStyle === "eyebrow" ? eyebrow : "text-section font-semibold text-foreground"}>{heading}</h2> : <span />}
          {seeAll ? (
            <Button variant="ghost" size="sm" onClick={seeAll.onSelect} className={cn("text-muted-foreground font-semibold", headingStyle === "section" && "text-sm font-normal")}>
              {seeAll.label}{headingStyle === "section" ? <Chevron aria-hidden className="ms-1 size-4" /> : null}
            </Button>
          ) : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** How long the pointer rests on a tile before its loop starts. */
export const TILE_LOOP_DELAY_MS = 300;

/**
 * The hover loop of a tile: a muted, inline video (preload none) laid over the still. It starts after a short hover on a pointer screen or on
 * keyboard focus, and rewinds and pauses on leave or blur. Touch screens (`hover: none`) and reduced motion get no video at all, and a loop that
 * fails or is refused to play stays hidden, so the still always shows. The listeners go on the tile's card, which holds the focus.
 */
function TileLoop({ src }: { src: string }) {
  const video = useRef<HTMLVideoElement | null>(null);
  const reduced = useMatches("(prefers-reduced-motion: reduce)");
  const touch = useMatches("(hover: none)");
  const allowed = !reduced && !touch;
  const [active, setActive] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setPlaying(false); setFailed(false); }, [src]);
  useEffect(() => {
    const host = video.current?.closest<HTMLElement>('[data-slot="kit-card"]') ?? video.current?.parentElement;
    if (!allowed || !host) { setActive(false); return; }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const clear = () => { if (timer !== undefined) { clearTimeout(timer); timer = undefined; } };
    const enter = () => { clear(); timer = setTimeout(() => { timer = undefined; setActive(true); }, TILE_LOOP_DELAY_MS); };
    const leave = () => { clear(); setActive(false); };
    const focus = () => {
      // A mouse press also focuses the card; only keyboard focus starts the loop at once (the hover delay covers the pointer).
      let keyboard = true;
      try { keyboard = host.matches(":focus-visible"); } catch { /* no :focus-visible here: treat focus as keyboard */ }
      if (keyboard) { clear(); setActive(true); }
    };
    host.addEventListener("pointerenter", enter);
    host.addEventListener("pointerleave", leave);
    host.addEventListener("focusin", focus);
    host.addEventListener("focusout", leave);
    return () => {
      clear();
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("focusin", focus);
      host.removeEventListener("focusout", leave);
    };
  }, [allowed, src]);
  useEffect(() => {
    if (active && allowed) play(video.current);
    else { rewind(video.current); setPlaying(false); }
  }, [active, allowed]);
  if (!allowed || failed) return null;
  return (
    <video
      ref={(el) => { video.current = el; if (el) { el.muted = true; el.defaultMuted = true; } }}
      data-slot="media-tile-loop"
      data-playing={playing ? "" : undefined}
      src={src}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      className="pointer-events-none absolute inset-0 size-full object-cover opacity-0 data-[playing]:opacity-100 motion-safe:transition-opacity motion-safe:duration-[var(--motion-pill)]"
      onPlaying={() => setPlaying(true)}
      onError={() => setFailed(true)}
    />
  );
}

/** The tile's corners and bottom edge: badge, running time and progress, and the optional hover loop (`loop`, a muted mp4 address). Shared with any media tile the kit draws. */
export function MediaTileOverlay({ progress = 0, badge, meta, label, hasSafeImageLabel = false, metaPlacement = "end", badgeStyle = "default", loop }: { progress?: number; badge?: ReactNode; meta?: ReactNode; label?: string; hasSafeImageLabel?: boolean; metaPlacement?: "end" | "start"; badgeStyle?: "default" | "mono"; loop?: string }) {
  return (
    <>
      {loop ? <TileLoop src={loop} /> : null}
      {label && !hasSafeImageLabel ? <span data-slot="media-tile-label" className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-[image:var(--art-scrim-strong)] px-3 pb-2 pt-8 text-left text-base leading-5 text-[var(--art-foreground)]" style={{ fontSize: "16px", fontWeight: "var(--look-weight-section, 500)", letterSpacing: "var(--look-tracking-section, normal)" }}>{label}</span> : null}
      {badge ? <span className={cn("absolute start-2 top-2 flex", badgeStyle === "mono" && "rounded-md bg-[var(--art-overlay)] px-1.5 py-1 font-mono text-[length:var(--font-size-badge)] font-semibold text-[var(--art-foreground)] backdrop-blur-sm")} data-slot="media-tile-badge">{badge}</span> : null}
      {meta ? (
        <span
          className={cn("absolute bottom-2 rounded-md bg-[var(--art-overlay)] px-1.5 py-0.5 text-xs font-semibold text-[var(--art-foreground)] tabular-nums", metaPlacement === "start" ? "start-2" : "end-2")}
          data-slot="media-tile-meta"
        >
          {meta}
        </span>
      ) : null}
      {progress > 0 ? (
        <span
          role="progressbar"
          aria-label={i18n._({ id: "ui.Played", message: "Played" })}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          className="absolute inset-x-0 bottom-0 h-1 bg-[var(--art-track)]"
          data-slot="media-tile-progress"
        >
          <span className="block h-full bg-[var(--progress-accent)]" style={{ width: `${progress * 100}%` }} />
        </span>
      ) : null}
    </>
  );
}

function hasSafeImageTileLabel(node: ReactNode): boolean {
  return Children.toArray(node).some((child) => {
    if (!isValidElement(child)) return false;
    if (child.type === SafeImage) return Boolean((child.props as { label?: unknown }).label);
    return hasSafeImageTileLabel((child.props as { children?: ReactNode }).children);
  });
}

function hasArtTile(node: ReactNode): boolean {
  return Children.toArray(node).some((child) => {
    if (!isValidElement(child)) return false;
    if (child.type === "img" || child.type === SafeImage) return true;
    return hasArtTile((child.props as { children?: ReactNode }).children);
  });
}
