import { useEffect, useRef } from "react";

/** Observe a list's end and request another page when it approaches the viewport. */
export function useLoadMore(enabled: boolean, hasNextPage: boolean | undefined, isFetchingNextPage: boolean | undefined, fetchNextPage: () => unknown, rowCount: number) {
  const more = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = more.current;
    if (!enabled || !hasNextPage || isFetchingNextPage || !target || typeof IntersectionObserver === "undefined") return;
    const watcher = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage(); }, { rootMargin: "800px 0px" });
    watcher.observe(target);
    return () => watcher.disconnect();
  }, [enabled, hasNextPage, isFetchingNextPage, fetchNextPage, rowCount]);
  return more;
}
