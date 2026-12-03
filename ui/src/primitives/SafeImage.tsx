import { GeneratedCover } from "./GeneratedCover";
import { useEffect, useState, type ComponentProps, type ReactNode, type Ref, type SyntheticEvent } from "react";
import { cn } from "@/kit/utils";
import { getIcon } from "@/kit/icons";

export type ImageFallbackKind = "music" | "podcast" | "video" | "file" | "person" | "picture";
/** K5: what an empty or broken picture shows. `generated`: a textless generated cover seeded by `artSeed` (the item's id).
 * `icon`: the kind's icon, centred and large, with no cover (an unknown artist or album). */
export type SafeImageFallbackArt = "generated" | "icon";
type ImageProps = ComponentProps<"img">;

/** Tracks a failed source and clears the failure when the address changes. */
export function useImageFallback(src: string | undefined | null) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  useEffect(() => setFailedSrc(null), [src]);
  return {
    hasFallback: !src || failedSrc === src,
    onError: () => { if (src) setFailedSrc(src); },
    reset: () => setFailedSrc(null),
  };
}

const ICONS = {
  music: "music",
  podcast: "mic",
  video: "film",
  file: "file-text",
  person: "user-round",
  picture: "camera",
} as const satisfies Record<ImageFallbackKind, string>;

const CLASS_SIZES_WIDTH = /(?:^|\s)(?:size-|w-)/;
const CLASS_SIZES_HEIGHT = /(?:^|\s)(?:size-|h-)/;

// Theme tokens only: two stable accent choices make each missing cover feel like its own picture.
const SOFT_TINTS = ["--primary", "--hue-violet", "--hue-teal", "--hue-orange", "--hue-pink", "--hue-yellow", "--hue-green", "--hue-red"] as const;
function tintHash(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return h;
}

/** The first letters of the first two words, upper-cased ("Blue Hour" is "BH"); empty when the name has no letters. */
export function initials(name: string): string {
  const words = name.match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.slice(0, 2).map((w) => [...w][0]!.toUpperCase()).join("");
}

export interface SafeImageProps extends Omit<ImageProps, "src" | "onError"> {
  src?: string | null;
  kind?: ImageFallbackKind;
  fallbackContent?: ReactNode;
  fallbackAfterIcon?: ReactNode;
  /** PRO-LOOK-01: with a seed (the item's name) the empty or broken picture is a soft tinted tile (a theme-token tint picked from the
   * seed, the first letters of the name, or the kind's icon when it has none) instead of the flat gray square. */
  tintSeed?: string;
  /** With `tintSeed`: the tile shows the first letter of the name on the tint, no generated cover picture (podcast shows and episodes). */
  initialOnly?: boolean;
  /** K5: `generated` draws a textless generated cover seeded by `artSeed` (falling back to `tintSeed`); `icon` draws the kind icon
   * large and centred, no cover, no initial. Absent: the tile is drawn as before. */
  fallbackArt?: SafeImageFallbackArt;
  /** K5: seeds the generated cover and the tint; the item's id, so the same item always draws the same art. Never drawn as text. */
  artSeed?: string;
  /** K5: while a picture loads, a pulsing skeleton fills the box (an absolute overlay: the parent must be positioned) and swaps for
   * the picture on load. Not shown for an empty or broken source, which draw the fallback. */
  loadingSkeleton?: boolean;
  /** Optional name rendered on the art tile. */
  label?: string;
  onError?: ImageProps["onError"];
  imageRef?: Ref<HTMLImageElement>;
}

/** An image which always occupies its box, using the kit's themed icon tile when absent or broken. */
export function SafeImage({ src, alt = "", kind = "picture", fallbackContent, fallbackAfterIcon, tintSeed, initialOnly, fallbackArt, artSeed, loadingSkeleton, label, className, onError, imageRef, loading = "lazy", ...props }: SafeImageProps) {
  const fallback = useImageFallback(src);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const Icon = getIcon(ICONS[kind]);
  const hasBoxSizing = /(?:^|\s)(?:size-|w-full|w-\[|h-full|h-\[|aspect-)/.test(className ?? "") || props.width !== undefined || props.height !== undefined;
  const coverSeed = fallbackArt === "icon" ? undefined : (fallbackArt === "generated" ? (artSeed ?? tintSeed) : tintSeed);
  const seedHash = tintHash((fallbackArt ? artSeed : undefined) ?? tintSeed ?? alt ?? kind);
  const tintIndex = seedHash % SOFT_TINTS.length;
  const thirdTintIndex = (tintIndex + 2 + ((seedHash >>> 12) % (SOFT_TINTS.length - 2))) % SOFT_TINTS.length;
  const fourthTintIndex = (tintIndex + 3 + ((seedHash >>> 4) % (SOFT_TINTS.length - 3))) % SOFT_TINTS.length;
  const secondTintIndex = (tintIndex + 1 + ((seedHash >>> 8) % (SOFT_TINTS.length - 1))) % SOFT_TINTS.length;
  const ratio = kind === "video" ? "aspect-video" : kind === "person" ? "aspect-[3/4]" : "aspect-square";
  const fallbackClass = cn("@container/safe-art relative isolate overflow-hidden bg-[color-mix(in_oklab,var(--art-tint-a)_56%,var(--art-tint-b))] text-[var(--art-foreground)] flex items-center justify-center", !hasBoxSizing && `${ratio} w-full min-h-16`, className);
  if (fallback.hasFallback) {
    return (
      <span
        data-slot="safe-image-fallback"
        data-kind={kind}
        data-tinted=""
        data-fallback-art={fallbackArt}
        className={fallbackClass}
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        style={{
          // A width and height prop are the picture's intrinsic hints. When the class already sizes that axis (`size-full`,
          // `w-full`, `h-full`, a fixed `w-` or `h-`), the inline pixels would beat it, so a 320 x 240 hint on a 164 px tile drew the
          // box wider than the tile and pushed the centred icon out of view at 375 px. The class wins; the hint only fills a gap.
          ...(props.width !== undefined && !CLASS_SIZES_WIDTH.test(className ?? "") ? { width: typeof props.width === "number" ? `${props.width}px` : props.width } : {}),
          ...(props.height !== undefined && !CLASS_SIZES_HEIGHT.test(className ?? "") ? { height: typeof props.height === "number" ? `${props.height}px` : props.height } : {}),
          ["--art-tint-a" as string]: `var(${SOFT_TINTS[tintIndex]})`,
          ["--art-tint-b" as string]: `var(${SOFT_TINTS[secondTintIndex]})`,
          ["--art-tint-c" as string]: `var(${SOFT_TINTS[thirdTintIndex]})`,
          ["--art-tint-d" as string]: `var(${SOFT_TINTS[fourthTintIndex]})`,
          ...props.style,
        }}
      >
          {coverSeed && (fallbackArt === "generated" || !initialOnly) ? <GeneratedCover title={coverSeed} hash={seedHash} textless={fallbackArt === "generated"} /> : null}
          <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_22%_20%,color-mix(in_oklab,var(--art-tint-b)_48%,transparent),transparent_72%)]" />
          {fallbackContent ?? (fallbackArt === "icon" ? <Icon data-slot="safe-image-icon" aria-hidden className="size-[clamp(20px,40%,64px)] opacity-80" /> : initialOnly && tintSeed && !fallbackArt && initials(tintSeed) ? <span data-slot="safe-image-initial" aria-hidden className="text-[clamp(18px,38%,48px)] font-semibold leading-none">{[...initials(tintSeed)][0]}</span> : <Icon data-slot="safe-image-icon" aria-hidden className="absolute right-2 top-2 size-[clamp(14px,16%,28px)] opacity-75" />)}
          {fallbackAfterIcon}
          {label ? <span data-slot="safe-image-label" className="absolute inset-x-0 bottom-0 truncate bg-[image:var(--art-scrim-strong)] px-3 pb-2 pt-6 text-left text-base font-medium leading-5 text-[var(--art-foreground)]">{label}</span> : null}
      </span>
    );
  }
  const waiting = Boolean(loadingSkeleton) && loadedSrc !== src;
  const image = (
    <img
      {...props}
      ref={loadingSkeleton ? (el: HTMLImageElement | null) => {
        // A picture already in the cache can finish before React attaches onLoad.
        if (el && el.complete && el.naturalWidth > 0) setLoadedSrc(src ?? null);
        if (typeof imageRef === "function") imageRef(el);
        else if (imageRef) imageRef.current = el;
      } : imageRef}
      src={src!}
      alt={alt}
      loading={loading}
      className={waiting ? cn(className, "opacity-0") : className}
      data-loading={waiting ? "" : undefined}
      onLoad={(event: SyntheticEvent<HTMLImageElement>) => { if (loadingSkeleton) setLoadedSrc(src ?? null); props.onLoad?.(event); }}
      onError={(event: SyntheticEvent<HTMLImageElement>) => { fallback.onError(); onError?.(event); }}
    />
  );
  if (!loadingSkeleton) return image;
  return (
    <>
      {image}
      {waiting ? <span data-slot="safe-image-skeleton" aria-hidden className="pointer-events-none absolute inset-0 bg-[var(--muted)] motion-safe:animate-pulse" /> : null}
    </>
  );
}
