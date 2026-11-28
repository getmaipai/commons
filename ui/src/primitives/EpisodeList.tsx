import { Fragment, type ReactNode } from "react";
import { EpisodeRow, type EpisodeRowProps } from "@/kit/primitives/EpisodeRow";

export function EpisodeList<T>({ items, getKey, renderEpisode, getGroup, }: { items: readonly T[]; getKey: (item: T) => string; renderEpisode: (item: T) => EpisodeRowProps & { badge?: ReactNode }; getGroup?: (item: T) => string | undefined }) {
  let previousGroup: string | undefined;
  let hasPreviousGroup = false;
  let hasDrawnHeading = false;
  return <ul data-slot="episode-list" className="m-0 flex min-w-0 flex-col p-0">{items.map((item) => {
    const group = getGroup?.(item);
    const showHeading = group !== undefined && (!hasPreviousGroup || group !== previousGroup);
    const firstHeading = showHeading && !hasDrawnHeading;
    if (showHeading) hasDrawnHeading = true;
    previousGroup = group;
    hasPreviousGroup = group !== undefined;
    return <Fragment key={getKey(item)}>{showHeading ? <li role="presentation" className={`list-none px-2 pb-1 text-lg font-bold text-muted-foreground${firstHeading ? "" : " pt-5"}`}>{group}</li> : null}<EpisodeRow {...renderEpisode(item)} /></Fragment>;
  })}</ul>;
}
