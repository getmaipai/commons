import { useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { Badge } from "@/kit/ui/badge";
import { Button } from "@/kit/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/kit/ui/dialog";
import { Drawer, DrawerContent, DrawerTitle } from "@/kit/ui/drawer";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/kit/ui/hover-card";
import { SafeImage } from "@/kit/primitives/SafeImage";
import { useMatches } from "@/kit/elements/option-cards";
import { getIcon } from "@/kit/icons";
import { i18n } from "@/kit/i18n";

/** What a title's hover card and More info show. Every field comes from a row the viewer was already given; nothing is asked for here. */
export type MediaInfo = {
  key: string;
  title: string;
  art?: string;
  /** A same-origin clip, played muted. */
  preview?: string;
  creator?: string;
  /** Short facts: length, year, views. */
  meta: string[];
  tags: string[];
  description?: string;
  onPlay?: () => void;
  actions: Array<{ icon: string; label: string; onSelect: () => void }>;
};

/** The wait before a hovered tile grows into its card. */
export const HOVER_CARD_DELAY_MS = 500;
const MORE_LIMIT = 6;

function Preview({ info, muted = true }: { info: MediaInfo; muted?: boolean }) {
  const reduced = useMatches("(prefers-reduced-motion: reduce)");
  const video = useRef<HTMLVideoElement | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [info.preview]);
  useEffect(() => { if (video.current) video.current.muted = muted; }, [muted, info.preview]);
  return (
    <div data-slot="media-info-art" className="relative aspect-video w-full overflow-hidden bg-muted">
      {info.preview && !reduced && !failed
        ? <video ref={video} data-slot="media-info-preview" aria-hidden tabIndex={-1} src={info.preview} poster={info.art} autoPlay muted playsInline loop onError={() => setFailed(true)} className="size-full object-cover" />
        : <SafeImage src={info.art} alt="" tintSeed={info.title} className="size-full object-cover" />}
    </div>
  );
}

function IconAction({ icon, label, title, onSelect, variant = "outline" }: { icon: string; label: string; title: string; onSelect: () => void; variant?: "outline" | "inverse" }) {
  const Icon = getIcon(icon);
  return (
    <Button type="button" size="icon" variant={variant} className="rounded-full" title={label} aria-label={`${label}: ${title}`} onClick={onSelect}>
      <Icon aria-hidden="true" />
    </Button>
  );
}

function ActionRow({ info, extra }: { info: MediaInfo; extra?: ReactNode }) {
  return (
    <div data-slot="media-info-actions" className="flex flex-wrap items-center gap-2">
      {info.onPlay ? <IconAction icon="play" variant="inverse" label={i18n._({ id: "ui.Play", message: "Play" })} title={info.title} onSelect={info.onPlay} /> : null}
      {info.actions.map((action) => <IconAction key={action.label} icon={action.icon} label={action.label} title={info.title} onSelect={action.onSelect} />)}
      {extra ? <span className="ms-auto flex gap-2">{extra}</span> : null}
    </div>
  );
}

const Facts = ({ info }: { info: MediaInfo }) => info.meta.length || info.creator
  ? <p data-slot="media-info-meta" className="text-sm text-muted-foreground">{[info.creator, ...info.meta].filter(Boolean).join(" · ")}</p>
  : null;

const Tags = ({ tags }: { tags: string[] }) => tags.length
  ? <ul data-slot="media-info-tags" className="flex flex-wrap gap-1">{tags.map((tag) => <li key={tag}><Badge variant="secondary">{tag}</Badge></li>)}</ul>
  : null;

/** A pointer that rests on a tile grows it into a card over the row. Never on a touch screen; the tile itself is untouched. */
export function MediaHoverCard({ info, onExpand, children }: { info: MediaInfo; onExpand: () => void; children: ReactElement }) {
  const touch = useMatches("(hover: none)");
  const anchor = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState(0);
  if (touch) return children;
  return (
    <HoverCard open={open} openDelay={HOVER_CARD_DELAY_MS} closeDelay={120} onOpenChange={(next) => { if (next) setHeight(anchor.current?.offsetHeight ?? 0); setOpen(next); }}>
      <HoverCardTrigger asChild><div ref={anchor} className="min-w-0">{children}</div></HoverCardTrigger>
      <HoverCardContent data-testid="media-hover-card" side="bottom" sideOffset={-height} className="w-80 overflow-hidden p-0">
        <Preview info={info} />
        <div className="flex flex-col gap-2 p-3">
          <ActionRow info={info} extra={<IconAction icon="chevron-down" label={i18n._({ id: "ui.More info", message: "More info" })} title={info.title} onSelect={() => { setOpen(false); onExpand(); }} />} />
          <p className="line-clamp-2 text-sm font-semibold">{info.title}</p>
          <Facts info={info} />
          <Tags tags={info.tags.slice(0, 4)} />
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}

/** More info over the page: a dialog on a computer, a bottom sheet on a phone. `related` are other titles from the same row. */
export function MediaInfoOverlay({ info, related, open, sheet, onOpenChange, onShow }: {
  info: MediaInfo | null; related: MediaInfo[]; open: boolean; sheet: boolean; onOpenChange: (open: boolean) => void; onShow: (key: string) => void;
}) {
  const [muted, setMuted] = useState(true);
  useEffect(() => { setMuted(true); }, [info?.key, open]);
  if (!info) return null;
  const shown = info;
  const reordered = [...related.filter((other) => other.creator && other.creator === shown.creator), ...related.filter((other) => !other.creator || other.creator !== shown.creator)]
    .filter((other) => other.key !== shown.key).slice(0, MORE_LIMIT);
  const sound = muted ? i18n._({ id: "ui.Turn sound on", message: "Turn sound on" }) : i18n._({ id: "ui.Turn sound off", message: "Turn sound off" });
  const Title = sheet ? DrawerTitle : DialogTitle;
  const body = (
    <div data-testid="media-info" className="flex min-h-0 flex-col gap-4">
      <div className="overflow-hidden rounded-lg"><Preview info={shown} muted={muted} /></div>
      <Title>{shown.title}</Title>
      <ActionRow info={shown} extra={shown.preview ? <IconAction icon={muted ? "volume-x" : "volume-2"} label={sound} title={shown.title} onSelect={() => setMuted(!muted)} /> : undefined} />
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <div className="flex min-w-0 flex-col gap-2">
          <Facts info={{ ...shown, creator: undefined }} />
          {shown.description ? <p data-slot="media-info-description" className="text-sm whitespace-pre-line">{shown.description}</p> : null}
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          {shown.creator ? <p className="text-sm"><span className="text-muted-foreground">{i18n._({ id: "ui.From", message: "From" })} </span>{shown.creator}</p> : null}
          <Tags tags={shown.tags} />
        </div>
      </div>
      {reordered.length ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">{i18n._({ id: "ui.More like this", message: "More like this" })}</h3>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {reordered.map((other) => (
              <li key={other.key} className="min-w-0">
                <button type="button" className="flex w-full min-w-0 flex-col gap-1 rounded-lg text-start focus-visible:ring-2 focus-visible:ring-ring" onClick={() => onShow(other.key)}>
                  <span className="block aspect-video w-full overflow-hidden rounded-lg bg-muted"><SafeImage src={other.art} alt="" tintSeed={other.title} className="size-full object-cover" /></span>
                  <span className="line-clamp-2 text-sm">{other.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
  return sheet
    ? <Drawer open={open} onOpenChange={onOpenChange}><DrawerContent aria-describedby={undefined}><div className="max-h-[85dvh] overflow-y-auto p-4">{body}</div></DrawerContent></Drawer>
    : <Dialog open={open} onOpenChange={onOpenChange}><DialogContent size="xl" scroll="viewport" aria-describedby={undefined}>{body}</DialogContent></Dialog>;
}
