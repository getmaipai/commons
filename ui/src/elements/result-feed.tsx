"use client";

import { i18n, kitLocaleTag } from "@/kit/i18n"
import { useState } from "react";
import { SlidersHorizontalIcon } from "lucide-react";
import { cn } from "cn";
import { useIsPhoneLayout } from "@/kit/hooks/useIsPhoneLayout";
import { Button } from "@/kit/ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/kit/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/kit/ui/popover";
import { Badge } from "@/kit/ui/badge";
import { Label } from "@/kit/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/kit/ui/select";
import { Switch } from "@/kit/ui/switch";
import { SafeImage } from "@/kit/primitives/SafeImage";
import { DayDivider } from "./day-separator";
import { eyebrow } from "./surfaces";
import { VideoPlayer, defaultCopy as videoPlayerCopy, download as downloadClip, type VideoPlayerProps } from "./video-player";
import { MediaStage, type MediaStagePill } from "./media-stage";
import { FactsLine } from "./facts-line";
import { LockTile, type LockedRow } from "./adult-lock";
import { useInsertedKeys } from "@/kit/hooks/useInsertedKeys";

export interface ResultFeedReference {
  label: string;
  /** A same-origin picture path; a chip without one shows its label alone. */
  thumb?: string;
}

/** The props of one entry's `VideoPlayer`. Passed straight through, so the player's own built-in actions (Stop, Try again,
 * Make another, Render, Another still, Edit words, Favorite), `notice` and `disabledReason` arrive exactly as the Element names them. */
export type ResultFeedPlayerProps = VideoPlayerProps | (Record<string, unknown> & { status: string; prompt: string });

export interface ResultFeedEntry {
  key: string;
  /** What the person asked for. */
  words: string;
  tags?: string[];
  references?: ResultFeedReference[];
  /** The day heading this entry sits under ("Today"); entries are newest first, so a day's entries are next to each other. */
  day?: string;
  /** VIDEO-KIT-01: one plain line the server wrote ("Full HD · 5 s · 1920×1088"), drawn in the facts line under the words (under the stage in the `stage` look). */
  facts?: string;
  chips?: { icon?: string; label: string }[];
  date?: string;
  player: ResultFeedPlayerProps;
}

/** ADULT-LOCK-01: the redacted entry of a locked clip: `{ key, locked: true, making? }` and nothing else. The feed never reads
 * any other field of it and draws every locked entry as ONE lock tile after the open entries, whatever their number. */
export type ResultFeedLockedEntry = LockedRow & { key: string };

export type ResultFeedFilter =
  | { kind: "toggle"; id: string; label: string; value: boolean; onValueChange(next: boolean): void }
  | { kind: "select"; id: string; label: string; value: string; options: { value: string; label: string }[]; onValueChange(next: string): void };

/** Day label for a date: Today, Yesterday, then "Mon, Nov 2" (the year only when it is not this year). */
export function feedDayLabel(date: Date, now: Date = new Date()): string {
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((start(now) - start(date)) / 86_400_000);
  if (days === 0) return i18n._({ id: "ui.Today", message: "Today" });
  if (days === 1) return i18n._({ id: "ui.Yesterday", message: "Yesterday" });
  return date.toLocaleDateString(kitLocaleTag(), { weekday: "short", month: "short", day: "numeric", year: date.getFullYear() === now.getFullYear() ? undefined : "numeric" });
}

function shorten(text: string, max = 60): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

interface Group {
  key: string;
  label?: string;
  entries: ResultFeedEntry[];
}

/** VIDEO-KIT-01: a finished take, the only kind of entry the `stage` look draws as a stage: `ready` with a picture or a clip. */
function isFinished(entry: ResultFeedEntry): boolean {
  const player = entry.player as Partial<VideoPlayerProps>;
  return player.status === "ready" && Boolean(player.src || player.poster || player.still);
}

/** The floating pills of a finished stage entry, from the same props the VideoPlayer takes: Download, Share, the row's own actions,
 * Make another and Favorite, each with the host's `disabledReason`. A retake-from item needs the player's clock and is left out. */
function stagePills(entry: ResultFeedEntry): MediaStagePill[] {
  const p = entry.player as Partial<VideoPlayerProps>;
  const text = { ...videoPlayerCopy(), ...p.copy };
  const reasonOf = (name: keyof NonNullable<VideoPlayerProps["controls"]>) => p.controls?.[name]?.disabledReason;
  const pills: MediaStagePill[] = [];
  if (p.src) pills.push({ id: "download", label: text.download, icon: "download", onSelect: () => (p.onDownload ? p.onDownload() : downloadClip(p.src!, p.downloadName ?? "video.mp4")) });
  if (p.onShare) pills.push({ id: "share", label: text.share, icon: "share", onSelect: p.onShare });
  (p.actionItems ?? []).forEach((item, i) => {
    if (item.kind === "retake_from" || !(item.when ?? ["ready"]).includes("ready")) return;
    pills.push({ id: item.key ?? `item-${i}`, label: item.label, icon: item.icon, onSelect: () => item.onSelect?.(), disabled: Boolean(item.disabledReason || item.busy), reason: item.disabledReason });
  });
  if (p.onMakeAnother) pills.push({ id: "make-another", label: text.makeAnother, icon: "wand-sparkles", onSelect: p.onMakeAnother, disabled: Boolean(reasonOf("makeAnother")), reason: reasonOf("makeAnother") });
  if (p.onFavorite) pills.push({ id: "favorite", label: text.favorite, icon: "heart", pressed: Boolean(p.favorite), onSelect: () => p.onFavorite!(!p.favorite), disabled: Boolean(reasonOf("favorite")), reason: reasonOf("favorite") });
  return pills;
}

/** Gathers entries, keeping the feed's newest-first order: by day, by their words, or not at all. */
export function groupFeedEntries(entries: ResultFeedEntry[], by: "day" | "words" | "none"): Group[] {
  const groups: Group[] = [];
  const index = new Map<string, Group>();
  for (const entry of entries) {
    const key = by === "words" ? `w:${entry.words}` : by === "day" ? `d:${entry.day ?? ""}` : "all";
    let group = index.get(key);
    if (!group) {
      const label = by === "words" ? entry.words : by === "day" ? entry.day : undefined;
      group = { key, label, entries: [] };
      index.set(key, group);
      groups.push(group);
    }
    group.entries.push(entry);
  }
  return groups;
}

function FilterControls({ filters, idPrefix, headingStyle = "default" }: { filters: ResultFeedFilter[]; idPrefix: string; headingStyle?: "default" | "eyebrow" }) {
  const labelClass = headingStyle === "eyebrow" ? eyebrow : undefined;
  return (
    <>
      {filters.map((filter) =>
        filter.kind === "toggle" ? (
          <div key={filter.id} className="flex items-center gap-2">
            <Switch id={`${idPrefix}-${filter.id}`} checked={filter.value} onCheckedChange={filter.onValueChange} />
            <Label htmlFor={`${idPrefix}-${filter.id}`} className={labelClass}>{filter.label}</Label>
          </div>
        ) : (
          <div key={filter.id} className="flex items-center gap-2">
            <Label htmlFor={`${idPrefix}-${filter.id}`} className={labelClass}>{filter.label}</Label>
            <Select value={filter.value} onValueChange={filter.onValueChange}>
              <SelectTrigger id={`${idPrefix}-${filter.id}`} aria-label={filter.label}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {filter.options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ),
      )}
    </>
  );
}

/** How many filters are away from their starting value (a toggle on, a select not on its first option). */
function activeFilters(filters: ResultFeedFilter[]): number {
  return filters.filter((f) => (f.kind === "toggle" ? f.value : f.value !== f.options[0]?.value)).length;
}

/** VIDEO-UI-14 (item 6): the same controls behind one View button: a popover, and the kit's bottom sheet on a phone. */
function FilterView({ filters, headingStyle = "default" }: { filters: ResultFeedFilter[]; headingStyle?: "default" | "eyebrow" }) {
  const phone = useIsPhoneLayout();
  const [open, setOpen] = useState(false);
  const active = activeFilters(filters);
  const trigger = (
    <Button type="button" variant="outline" size="sm" data-slot="result-feed-view" aria-haspopup="dialog" aria-expanded={open} onClick={phone ? () => setOpen(true) : undefined}>
      <SlidersHorizontalIcon aria-hidden />
      {i18n._({ id: "ui.View", message: "View" })}
      {active > 0 ? <span data-slot="result-feed-view-count" aria-label={i18n._({ id: "ui.{active} on", message: "{active} on", values: { active } })} className="bg-primary text-primary-foreground inline-flex min-w-4 items-center justify-center rounded-full px-1 text-xs tabular-nums">{active}</span> : null}
    </Button>
  );
  const body = <div role="group" aria-label={i18n._({ id: "ui.Filter results", message: "Filter results" })} className="flex flex-col gap-4"><FilterControls filters={filters} idPrefix="result-feed-view" headingStyle={headingStyle} /></div>;
  return (
    <div data-slot="result-feed-filters" data-presentation="popover" className="flex min-w-0 items-center gap-3">
      {phone ? (
        <>
          {trigger}
          <Drawer open={open} onOpenChange={setOpen}>
            <DrawerContent aria-describedby={undefined}>
              <DrawerHeader><DrawerTitle>{i18n._({ id: "ui.View", message: "View" })}</DrawerTitle></DrawerHeader>
              <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">{body}</div>
            </DrawerContent>
          </Drawer>
        </>
      ) : (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
          <PopoverContent width="auto" align="start" aria-label={i18n._({ id: "ui.View", message: "View" })} className="w-[min(92vw,20rem)]">{body}</PopoverContent>
        </Popover>
      )}
      <span className="text-muted-foreground min-w-0 truncate text-sm">{filters.map((f, i) => (i === 0 ? f.label : f.label.toLowerCase())).join(", ")}</span>
    </div>
  );
}

/**
 * VIDEO-UI-04 (K10): a newest-first feed of generated clips. Each entry shows its words, tags and reference chips (a Start
 * frame with its thumbnail), then one `VideoPlayer` in whatever status the job has. A filter bar (toggles and selects)
 * sits above, and entries are gathered under `DayDivider` headings, or under their words. Pure: every entry, handler and
 * string is a prop; the schema node (`result_feed`) fills them and keeps running entries current (`poll_while`).
 */
export function ResultFeed({
  entries: allEntries,
  filters = [],
  grouping = "day",
  groupNoun,
  label = i18n._({ id: "ui.Results", message: "Results" }),
  empty,
  look = "default",
  filtersPresentation = "inline",
  onUnlock,
  headingStyle = "default",
  overlayActions = false,
}: {
  entries: (ResultFeedEntry | ResultFeedLockedEntry)[];
  filters?: ResultFeedFilter[];
  grouping?: "day" | "words" | "none";
  groupNoun?: { one: string; other: string };
  /** The feed's accessible name. */
  label?: string;
  /** Shown instead of the list when there are no entries (the filter bar stays). */
  empty?: React.ReactNode;
  /** VIDEO-UI-14: `media` draws the feed picture first: the newest entry wide, the rest in a grid (two columns only while the feed's own
   * pane gives each at least 320 px, one otherwise), the tags on the picture, the words once under it, and the player's icon row over
   * the picture on hover or focus (always on touch). VIDEO-KIT-01: `stage` draws each finished entry (`ready` with a picture or a clip) as one
   * big `MediaStage`, one per row in a single column: the picture or a muted looping take under a scrim, the words as a pill at the top left,
   * the row's actions as floating pills at the top right, the `facts` line under it; every other entry keeps the default layout.
   * Default `default`: one column, the words above the player. */
  look?: "default" | "media" | "stage" | "card";
  /** VIDEO-UI-14: `popover` puts the filters behind one View button (a sheet on a phone). Default `inline`. */
  filtersPresentation?: "inline" | "popover";
  /** ADULT-LOCK-01: called when the lock tile is pressed. Absent: the tile opens the page's passcode dialog (`AdultLockProvider`). */
  onUnlock?: () => void;
  /** VIDEO-STUDIO-03 (K5): `eyebrow` draws the day headings, and the filter labels, as a small uppercase tracked line. Default `default`. */
  headingStyle?: "default" | "eyebrow";
  /** VIDEO-KIT-01: the VideoPlayer's `overlayActions` for every entry, in the default and media looks: the row actions as floating pills on a finished picture. Default false. */
  overlayActions?: boolean;
}) {
  const entries: ResultFeedEntry[] = [];
  let hasLocked = false;
  let making = false;
  for (const entry of allEntries) {
    if ((entry as { locked?: unknown }).locked === true) {
      hasLocked = true;
      if ((entry as ResultFeedLockedEntry).making === true) making = true;
    } else entries.push(entry as ResultFeedEntry);
  }
  const groups = groupFeedEntries(entries, grouping);
  const inserted = useInsertedKeys(entries.map((entry) => entry.key));
  const media = look === "media";
  const stage = look === "stage";
  const card = look === "card";
  const pillsOn = overlayActions ? { overlayActions: true } : {};
  return (
    <section data-slot="result-feed" aria-label={label} className={cn("flex w-full flex-col gap-4", (media || card) && "@container")} data-look={media ? "media" : stage ? "stage" : card ? "card" : undefined}>
      {filters.length > 0 && filtersPresentation === "popover" ? <FilterView filters={filters} headingStyle={headingStyle} /> : null}
      {filters.length > 0 && filtersPresentation !== "popover" ? (
        <div data-slot="result-feed-filters" role="group" aria-label={i18n._({ id: "ui.Filter results", message: "Filter results" })} className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <FilterControls filters={filters} idPrefix="result-feed" headingStyle={headingStyle} />
        </div>
      ) : null}
      {entries.length === 0 && !hasLocked ? empty ?? null : null}
      {groups.map((group) => (
        <div key={group.key} data-slot="result-feed-group" className="flex flex-col gap-4">
          {group.label ? (() => {
            const noun = groupNoun ?? { one: i18n._({ id: "ui.clip", message: "clip" }), other: i18n._({ id: "ui.clips", message: "clips" }) };
            const text = grouping === "words" ? shorten(group.label) : i18n._({ id: "ui.{label}, {count} {noun}", message: "{label}, {count} {noun}", values: { label: group.label, count: group.entries.length, noun: group.entries.length === 1 ? noun.one : noun.other } });
            return headingStyle === "eyebrow" ? <h3 data-slot="result-feed-group-heading" className={eyebrow}>{text}</h3> : <DayDivider label={text} />;
          })() : null}
          {(() => {
            const articles = group.entries.map((entry) => {
              const first = media && entry.key === entries[0]?.key;
              const player = entry.player as VideoPlayerProps;
              const picked = [...(entry.references?.map((r) => r.label) ?? []), ...(entry.tags ?? [])];
              return (
                <article key={entry.key} data-slot="result-feed-entry" data-status={entry.player.status} data-first={first ? "true" : undefined} aria-label={shorten(entry.words)} className={cn("flex min-w-0 flex-col gap-2", first && "@2xl:col-span-2", inserted.has(entry.key) && "motion-list")}>
                  {entry.player.status === "cancelled" ? (
                    <div data-slot="result-feed-stopped" className="border-border/60 bg-muted/30 flex min-h-12 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2 text-sm">
                      <p data-slot="result-feed-words" className="text-foreground min-w-0 flex-1 truncate">{entry.words}</p>
                      <p className="text-muted-foreground shrink-0">{i18n._({ id: "ui.Stopped. Nothing was kept.", message: "Stopped. Nothing was kept." })}</p>
                    </div>
                  ) : stage && isFinished(entry) ? (
                    <>
                      <MediaStage
                        size="stage"
                        description={entry.words}
                        media={{ still: player.poster ?? player.still, loop: player.src }}
                        state={player.src ? "looping" : "paused"}
                        titlePill={shorten(entry.words, 48)}
                        pills={stagePills(entry)}
                      />
                      <FactsLine>{entry.facts}</FactsLine>
                    </>
                  ) : card ? (
                    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-3">
                      <div className="min-w-0"><VideoPlayer {...player} {...pillsOn} size="full" caption={false} chrome="overlay" actionsReveal="hover" /></div>
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        {entry.chips?.length ? <ul data-slot="result-feed-chips" className="flex flex-wrap gap-1.5">{entry.chips.map((chip, i) => <li key={i}><Badge variant="secondary">{chip.label}</Badge></li>)}</ul> : null}
                        <p data-slot="result-feed-words" className="text-muted-foreground line-clamp-3 text-sm">{entry.words}</p>
                        <FactsLine>{entry.facts}</FactsLine>
                        {entry.date ? <time className="text-xs text-muted-foreground">{entry.date}</time> : null}
                      </div>
                    </div>
                  ) : media ? (
                    <>
                      <VideoPlayer {...player} {...pillsOn} size={first ? "xl" : "full"} caption={false} badges={picked} chrome="overlay" actionsReveal="hover" />
                      <p data-slot="result-feed-words" className="text-foreground line-clamp-2 text-sm">{entry.words}</p>
                      <FactsLine>{entry.facts}</FactsLine>
                    </>
                  ) : (
                    <>
                      <p data-slot="result-feed-words" className="text-foreground line-clamp-3 text-sm">{entry.words}</p>
                      <FactsLine>{entry.facts}</FactsLine>
                      {(entry.tags?.length ?? 0) > 0 || (entry.references?.length ?? 0) > 0 ? (
                        <ul data-slot="result-feed-tags" aria-label={i18n._({ id: "ui.Details", message: "Details" })} className="flex flex-wrap items-center gap-1.5">
                          {entry.references?.map((ref, i) => (
                            <li key={`ref-${i}`}>
                              <Badge variant="outline">
                                {ref.thumb ? <SafeImage src={ref.thumb} alt="" kind="picture" className="size-4 rounded-full object-cover" /> : null}
                                {ref.label}
                              </Badge>
                            </li>
                          ))}
                          {entry.tags?.map((tag, i) => (
                            <li key={`tag-${i}`}>
                              <Badge variant="secondary">{tag}</Badge>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      <VideoPlayer {...player} {...pillsOn} />
                    </>
                  )}
                </article>
              );
            });
            // The media look gathers a group's entries in a grid; the default look keeps them as direct children of the group.
            return media ? <div data-slot="result-feed-grid" className="grid min-w-0 grid-cols-1 gap-4 @2xl:grid-cols-2">{articles}</div> : articles;
          })()}
        </div>
      ))}
      {hasLocked ? (
        <div data-slot="result-feed-locked" className="flex max-w-3xl flex-col gap-4">
          <LockTile shape="card" making={making} onUnlock={onUnlock} />
        </div>
      ) : null}
    </section>
  );
}
