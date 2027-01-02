import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { getIcon } from "@/kit/icons";
import { Button } from "@/kit/ui/button";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/kit/ui/carousel";
import { cn, FOCUS_RING } from "@/kit/utils";
import { AmbientGlow } from "@/kit/primitives/AmbientGlow";
import { SafeImage, type ImageFallbackKind } from "@/kit/primitives/SafeImage";
import { i18n } from "@/kit/i18n";
import { Skeleton } from "@/kit/ui/skeleton";

/** One action on a slide. */
export interface BillboardAction {
  label: string;
  icon?: string;
  onSelect: () => void;
}

/** One slide: backdrop art, a short eyebrow line, the title, a subtitle, a primary action (Play) and optional
 * secondary ones (Watch later, More info). */
export interface BillboardSlide {
  id: string;
  /** Backdrop art (a hub file route). */
  art?: string;
  /** Small line over the title ("New from Nova Skywatch"). */
  eyebrow?: string;
  title: string;
  /** What the slide is (music, podcast, video...): picks the placeholder icon when the art is missing or broken. Overrides the billboard's `kind`. */
  kind?: ImageFallbackKind;
  subtitle?: string;
  /** Extra facts under the title (year, rating badge, seasons). */
  meta?: ReactNode;
  primary: BillboardAction;
  secondary?: BillboardAction[];
}

export interface BillboardProps {
  slides: readonly BillboardSlide[];
  /** Accessible name of the carousel. */
  label: string;
  /** `card`: a rounded card in the page flow. `hero`: full width and taller, the title set large (Shows and Films).
   * MEDIA-POLISH-01 `banner`: a short 340 px band from 640 px, so the first shelf shows under it (Videos, the approved
   * media mockup); on a phone it grows with its words, with room on top for the dots. */
  size?: "card" | "hero" | "banner" | "cinema";
  autoplay?: boolean;
  /** The placeholder icon for slides without art, by what the page shows: music a note, podcast a mic, video a film (default). */
  kind?: ImageFallbackKind;
  autoplayDelay?: number;
  /** The dwell preview slot: what to draw over a slide's backdrop after the person rests on it (a muted trailer).
   * Never shown under reduced motion. */
  renderPreview?: (slide: BillboardSlide) => ReactNode;
  dwellMs?: number;
  /** Reports the slide in view (for a page that shows its details elsewhere). */
  onSlideChange?: (slide: BillboardSlide) => void;
  /** Plex-style backdrop: a soft blurred color wash sampled once from each slide's art, behind the words at low opacity.
   * Static, silent on failure. Default on; `false` draws none. */
  ambient?: boolean;
  fit?: "cover" | "poster";
  dots?: "inside" | "below";
  loading?: boolean;
}

function Icon({ name }: { name: string }) {
  const Glyph = getIcon(name);
  return <Glyph className={name === "play" || name === "pause" ? "size-5 fill-current" : "size-5"} aria-hidden />;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return reduced;
}

/** A media home's rotating hero, composed from the kit's shadcn Carousel (Embla with its autoplay plugin): autoplay
 * pauses on hover, on focus, on a hidden tab (the plugin's own) and under reduced motion (the Carousel's own). */
export function Billboard({
  slides,
  label,
  size = "card",
  kind: billboardKind = "video",
  autoplay = true,
  autoplayDelay = 8000,
  renderPreview,
  dwellMs = 1500,
  onSlideChange,
  ambient = true,
  fit = "cover",
  dots = "inside",
  loading = false,
}: BillboardProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [containedArt, setContainedArt] = useState<Record<string, boolean>>({});
  const [current, setCurrent] = useState(0);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const dwell = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const changeRef = useRef(onSlideChange);
  changeRef.current = onSlideChange;

  useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      const index = api.selectedScrollSnap();
      setCurrent(index);
      setPreviewing(null);
      const slide = slides[index];
      if (slide) changeRef.current?.(slide);
    };
    onSelect();
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api, slides]);

  const stopDwell = useCallback(() => {
    if (dwell.current) clearTimeout(dwell.current);
    dwell.current = null;
  }, []);
  const startDwell = useCallback(
    (id: string) => {
      if (!renderPreview || reducedMotion) return;
      stopDwell();
      dwell.current = setTimeout(() => setPreviewing(id), dwellMs);
    },
    [renderPreview, reducedMotion, dwellMs, stopDwell],
  );
  useEffect(() => stopDwell, [stopDwell]);

  if (loading) return <div data-slot="billboard-skeleton" role="status" aria-label={i18n._({ id: "ui.Loading", message: "Loading" })} className="w-full"><Skeleton className={cn("aspect-[21/9] max-h-[36rem] w-full rounded-[var(--radius-card)] bg-foreground/[0.08]")} /></div>;
  if (slides.length === 0) return null;
  const hero = size === "hero";
  // `cinema`: edge to edge under the top bar (it cancels the page's 16 px padding) from 640 px, a 4:5 rounded card on a phone.
  const cinema = size === "cinema";

  return (
    <Carousel
      setApi={setApi}
      opts={{ loop: slides.length > 1 }}
      autoplay={autoplay && slides.length > 1}
      autoplayDelay={autoplayDelay}
      aria-label={label}
      data-slot="billboard"
      data-size={size}
      className={cn("dark overflow-hidden text-foreground", cinema ? "w-full rounded-[1.25rem] sm:-mx-4 sm:-mt-4 sm:w-[calc(100%+2rem)] sm:rounded-none" : "w-full", hero || cinema ? "" : "rounded-[var(--radius-card)]")}
    >
      <CarouselContent>
        {slides.map((slide, index) => (
          <CarouselItem
            key={slide.id}
            aria-label={i18n._({ id: "ui.{position} of {total}: {title}", message: "{position} of {total}: {title}", values: { position: index + 1, total: slides.length, title: slide.title } })}
            aria-current={index === current ? "true" : undefined}
            onMouseEnter={() => startDwell(slide.id)}
            onMouseLeave={() => {
              stopDwell();
              setPreviewing(null);
            }}
            onFocus={() => startDwell(slide.id)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                stopDwell();
                setPreviewing(null);
              }
            }}
          >
            <div
              data-art={containedArt[slide.id] ? "contained" : undefined}
              className={cn(
                "relative isolate flex w-full flex-col justify-end overflow-hidden bg-[var(--art-surface)]",
                cinema ? "aspect-[4/5] sm:aspect-auto sm:h-[clamp(420px,56vw,78vh)]" : hero ? "min-h-[28rem] sm:min-h-[36rem]" : size === "banner" ? "min-h-72 pt-14 sm:h-[340px] sm:min-h-0 sm:pt-0" : "aspect-[4/3] sm:aspect-[21/8]",
              )}
            >
              {slide.art ? (
                <>
                  {containedArt[slide.id] ? <>
                    <SafeImage src={slide.art} alt="" aria-hidden kind={slide.kind ?? billboardKind} className="absolute inset-0 -z-20 size-full object-cover scale-125 blur-2xl opacity-60" />
                    <div aria-hidden data-slot="billboard-art" className="absolute inset-0 -z-[15]">
                    <SafeImage src={slide.art} alt="" kind={slide.kind ?? billboardKind} onLoad={(event) => {
                        const image = event.currentTarget;
                        setContainedArt((previous) => ({ ...previous, [slide.id]: image.naturalWidth < 480 || image.naturalWidth / image.naturalHeight < 1.4 }));
                    }} className={cn("size-full", fit === "poster" ? "object-contain object-center" : "object-cover object-top")} />
                    </div>
                  </> : <SafeImage src={slide.art} alt="" kind={slide.kind ?? billboardKind} onLoad={(event) => {
                    const image = event.currentTarget;
                    setContainedArt((previous) => ({ ...previous, [slide.id]: image.naturalWidth < 480 || image.naturalWidth / image.naturalHeight < 1.4 }));
                  }} className="absolute inset-0 -z-20 size-full object-cover" />}
                </>
              ) : <SafeImage src={undefined} alt="" kind={slide.kind ?? billboardKind} className="absolute inset-0 -z-20 size-full object-cover" />}
              {ambient && slide.art ? <AmbientGlow still poster={slide.art} className="inset-0 -z-[12] data-[ready=true]:opacity-30" /> : null}
              {previewing === slide.id && renderPreview ? (
                <div className="absolute inset-0 -z-10" data-slot="billboard-preview">
                  {renderPreview(slide)}
                </div>
              ) : null}
              {/* The scrim that keeps the words readable over any art. */}
              <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[var(--background)] via-[color-mix(in_srgb,var(--background)_45%,transparent)] to-transparent" />
              {cinema ? <div aria-hidden data-slot="billboard-side-scrim" className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-[var(--background)] via-[color-mix(in_srgb,var(--background)_55%,transparent)] via-35% to-transparent to-65% sm:block" /> : null}
              <div className={cn("flex flex-col gap-3", cinema ? "max-w-[36rem] p-5 pb-14 sm:px-12 sm:pb-14" : cn("max-w-2xl", hero ? "p-6 sm:p-10" : "p-4 sm:p-6"), slides.length > 1 && (size === "banner" || size === "card") && "pb-14 sm:pb-0")}>
                {slide.eyebrow ? (
                  <p className="text-sm font-semibold tracking-widest text-[var(--art-eyebrow)] uppercase">{slide.eyebrow}</p>
                ) : null}
                <h2 className={cn("font-bold text-balance", cinema ? "line-clamp-2 text-[2rem] leading-9 font-extrabold tracking-tight sm:text-[3.5rem] sm:leading-[3.75rem]" : hero ? "text-4xl uppercase sm:text-6xl" : "text-2xl sm:text-3xl")}>{slide.title}</h2>
                {slide.meta ? <div className="flex flex-wrap items-center gap-2 text-sm">{slide.meta}</div> : null}
                {slide.subtitle ? <p className={cn("text-base text-pretty", cinema ? "line-clamp-2 hidden opacity-75 sm:block" : "opacity-90")}>{slide.subtitle}</p> : null}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button variant="inverse" className={cinema ? "h-12 rounded-full px-6 text-base font-semibold" : undefined} onClick={slide.primary.onSelect}>
                    <Icon name={slide.primary.icon ?? "play"} />
                    {slide.primary.label}
                  </Button>
                  {slide.secondary?.map((action) => (
                    <Button key={action.label} variant="secondary" className={cinema ? "h-12 rounded-full border border-foreground/10 bg-foreground/15 px-6 text-base backdrop-blur-xl" : undefined} onClick={action.onSelect}>
                      {action.icon ? <Icon name={action.icon} /> : null}
                      {action.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      {slides.length > 1 ? (
        <div className={cn("flex", dots === "below" ? "relative justify-end" : "absolute end-2 bottom-2")} data-slot="billboard-dots" data-position={dots}>
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              aria-label={i18n._({ id: "ui.Show {title}", message: "Show {title}", values: { title: slide.title } })}
              aria-current={index === current ? "true" : undefined}
              onClick={() => api?.scrollTo(index)}
              className={cn("flex size-12 items-center justify-center rounded-full", FOCUS_RING)}
            >
              <span
                aria-hidden
                className={cn("block h-2 rounded-full bg-foreground transition-all", index === current ? "w-6" : "w-2 opacity-50")}
              />
            </button>
          ))}
        </div>
      ) : null}
    </Carousel>
  );
}
