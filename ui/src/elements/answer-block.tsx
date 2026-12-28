"use client";

import { Component, type ComponentProps, type ReactNode } from "react";
import { AnswerBlock } from "@maipai/spec/gen/ts/answer-block.js";
import { cn } from "cn";
import { Chart } from "./chart";
import { ComparisonCard } from "./comparison-card";
import { DataTable, type DataTableColumn } from "./data-table";
import { ImageGallery } from "./image-gallery";
import { ScheduleCard } from "./schedule-card";
import { SpecSheet } from "./spec-sheet";
import { Timeline } from "./timeline";
import { TodoList } from "./todo-list";
import { WeatherCard } from "./weather-card";
import { StoryFeed } from "../primitives/StoryFeed";
import { ArticleView } from "../primitives/ArticleView";
import { MediaCard } from "./media-card";
import { Band } from "./band";
import { Album } from "./album";
import { SongStyleCard } from "./song-style";
import { Confirmation } from "./confirmation";
import { Countdown } from "./countdown";
import { EmailMessageCard, type EmailMessageAction } from "./email-message-card";

/**
 * GENUI-03a: the web renderer for a spec `AnswerBlock`. It validates the
 * block, then hands `props` straight to the kit Element named by `kind`
 * (the spec guarantees the two shapes match). Anything it cannot render,
 * an unknown kind, props that fail validation or an Element that throws,
 * shows the block's own `alt` sentence instead. It never throws.
 */
export interface AnswerBlockHandlers {
  /** Maps an image `src` (the spec carries a hub image id) to a URL the
   * browser can load. Unset: `src` is used as given. */
  resolveImageSrc?: (src: string) => string;
  /** An `image_gallery` tile was opened. */
  onImageOpen?: (blockId: string, imageId: string) => void;
  /** An `image_gallery` tile's Edit button was pressed; the button shows only when this is set. */
  onImageEdit?: (blockId: string, imageId: string) => void;
  /** A `schedule_card` toggle was pressed. Unset: the card is read-only. */
  onScheduleToggle?: (blockId: string) => void;
  /** Media and confirmation actions carry a semantic name and block id, never a route. */
  onAction?: (blockId: string, action: string, detail?: Record<string, unknown>) => void;
  /** Draw a block in its small form where its Element has one (today the
   * `weather_card`: the hero alone, for a dashboard card). Render-only. */
  compact?: boolean;
  /** Package pages: a weather card draws wide with its hourly strip. Render-only; not a spec field. */
  wide?: boolean;
  /** `story_feed` and `article` (NEWS-01): the actions the page declared and the one handler they fire. A block fires
   * an action with the story's own ids and never names a route; with no handler the block is read-only. */
  news?: { available: readonly string[]; onAction: (action: string, ids: Record<string, unknown>) => void };
  /** Grounded mail message actions, bound to the selected message and account ids. */
  emailMessage?: { onView?: (messageId: string, accountId: string) => void; onAction?: (messageId: string, action: EmailMessageAction, accountId: string) => void };
  /** `article`: the toolbar's back button. The page owns where back goes; unset, the button is not drawn. */
  onBack?: () => void;
}

export interface AnswerBlockViewProps
  extends AnswerBlockHandlers,
    Omit<ComponentProps<"div">, "children"> {
  /** A block as the hub delivers it. Validated here, so a record the schema
   * refuses, or a `kind` this kit does not know, falls back to `alt`. */
  block: unknown;
}

/** The block's `alt` sentence, or undefined when it has none. */
export function altOf(block: unknown): string | undefined {
  if (typeof block !== "object" || block === null) return undefined;
  const alt = (block as { alt?: unknown }).alt;
  return typeof alt === "string" && alt.trim() !== "" ? alt : undefined;
}

function Fallback({
  alt,
  kind,
  className,
  ...props
}: ComponentProps<"div"> & { alt: string | undefined; kind?: unknown }) {
  if (alt === undefined) return null;
  return (
    <div
      data-slot="answer-block"
      data-fallback=""
      data-kind={typeof kind === "string" ? kind : undefined}
      className={cn("text-muted-foreground max-w-sm text-[13px]", className)}
      {...props}
    >
      {alt}
    </div>
  );
}

class Guard extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

// `AnswerBlock` is a z.any() refined to exactly one kind's shape, so its
// inferred type is `any`; `kind` selects which props shape the cast names.
function renderKind(
  block: any,
  { resolveImageSrc, onImageOpen, onImageEdit, onScheduleToggle, onAction, compact, wide, news, onBack, emailMessage }: AnswerBlockHandlers,
): ReactNode {
  const props = block.props;
  switch (block.kind) {
    case "spec_sheet":
      return <SpecSheet {...props} visibleCount={props.rows.length} />;
    case "data_table":
      return (
        <DataTable
          {...props}
          columns={props.columns as DataTableColumn<Record<string, unknown>>[]}
        />
      );
    case "chart":
      return <Chart {...props} visibleCount={props.points.length} />;
    case "timeline":
      return <Timeline {...props} visibleCount={props.events.length} />;
    case "todo_list":
      return <TodoList {...props} />;
    case "image_gallery":
      return (
        <ImageGallery
          {...props}
          images={props.images.map((image: { src: string }) => ({
            ...image,
            src: resolveImageSrc ? resolveImageSrc(image.src) : image.src,
          }))}
          onOpen={onImageOpen && ((id) => onImageOpen(block.id, id))}
          onEditImage={onImageEdit && ((image) => onImageEdit(block.id, image.id))}
        />
      );
    case "schedule_card":
      return (
        <ScheduleCard
          {...props}
          onToggle={onScheduleToggle && (() => onScheduleToggle(block.id))}
        />
      );
    case "comparison":
      return <ComparisonCard {...props} />;
    case "weather_card": {
      // The block carries wind as `wind_speed` (km/h); the card calls it `wind`. sunrise and sunset keep their names.
      const { wind_speed: windSpeed, ...card } = props;
      return <WeatherCard {...card} wind={windSpeed} variant={compact ? "compact" : wide ? "wide" : "full"} />;
    }
    case "story_feed":
      return <StoryFeed data={props} available={news?.available as never} onAction={news && ((action, ids) => news.onAction(action, ids))} />;
    case "article":
      return <ArticleView data={props} available={news?.available as never} onAction={news && ((action, ids) => news.onAction(action, ids))} ids={{ story_id: props.story_id, item_id: props.item_id }} onBack={onBack} />;
    case "media_card":
      return <MediaCard {...props} resolveImageSrc={resolveImageSrc} onAction={onAction && ((action) => onAction(block.id, action))} />;
    case "band":
      return <Band {...props} resolveImageSrc={resolveImageSrc} onAction={onAction && ((action) => onAction(block.id, action))} onEdit={props.editable && onAction ? (patch) => onAction(block.id, "edit_band", { ...patch }) : undefined} />;
    case "album":
      return <Album {...props} resolveImageSrc={resolveImageSrc} onAction={onAction && ((action) => onAction(block.id, action))} onPlayTrack={onAction && ((mediaId) => onAction(block.id, "play_track", { media_id: mediaId }))} onEdit={props.editable && onAction ? (patch) => onAction(block.id, "edit_album", { ...patch }) : undefined} />;
    case "song_style": {
      const { key: musicKey, ...rest } = props;
      return <SongStyleCard {...rest} musicKey={musicKey} onAction={onAction && ((action) => onAction(block.id, action))} onEdit={props.editable && onAction ? (patch) => onAction(block.id, "edit_song_style", { ...patch }) : undefined} />;
    }
    case "confirmation":
      return <Confirmation {...props} onUndo={onAction && (() => onAction(block.id, "undo"))} />;
    case "countdown":
      return <Countdown {...props} />;
    case "email_message":
      return <EmailMessageCard {...props} onView={emailMessage?.onView} onAction={emailMessage?.onAction} />;
    default:
      return null;
  }
}

export function AnswerBlockView({
  block,
  resolveImageSrc,
  onImageOpen,
  onImageEdit,
  onScheduleToggle,
  onAction,
  compact,
  wide,
  news,
  onBack,
  emailMessage,
  className,
  ...props
}: AnswerBlockViewProps) {
  const alt = altOf(block);
  const fallback = (
    <Fallback
      alt={alt}
      kind={(block as { kind?: unknown } | null)?.kind}
      className={className}
      {...props}
    />
  );
  let parsed: ReturnType<typeof AnswerBlock.safeParse>;
  try {
    parsed = AnswerBlock.safeParse(block);
  } catch {
    return fallback;
  }
  if (!parsed.success) return fallback;
  const valid = parsed.data;
  return (
    <Guard fallback={fallback}>
      <div
        data-slot="answer-block"
        data-kind={valid.kind}
        className={className}
        {...props}
      >
        {renderKind(valid, { resolveImageSrc, onImageOpen, onImageEdit, onScheduleToggle, onAction, compact, wide, news, onBack, emailMessage })}
      </div>
    </Guard>
  );
}
