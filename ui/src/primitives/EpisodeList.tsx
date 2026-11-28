import type { ReactNode } from "react";
import { EpisodeRow, type EpisodeRowProps } from "@/kit/primitives/EpisodeRow";

export function EpisodeList<T>({ items, getKey, renderEpisode }: { items: readonly T[]; getKey: (item: T) => string; renderEpisode: (item: T) => EpisodeRowProps & { badge?: ReactNode } }) {
  return <ul data-slot="episode-list" className="m-0 flex min-w-0 flex-col p-0">{items.map((item) => <EpisodeRow key={getKey(item)} {...renderEpisode(item)} />)}</ul>;
}
