import { Skeleton } from "@/kit/ui/skeleton";
import { i18n } from "@/kit/i18n";
import { ROUTE_SKELETON_DELAY_MS } from "./RouteSkeleton";

/** The loading placeholder for a card of rows: one placeholder per row about to appear, each at a settings row's own height (60 px),
 * inside the card's own border. Three 48 px bars stood in for every card before, so a one-row card shrank and a six-row card grew when
 * its rows arrived, and everything under it moved. Same 200 ms hold as `RouteSkeleton`: the room is kept at once, the pulse shows late. */
export function RowsSkeleton({ rows = 3, label = i18n._({ id: "ui.Loading", message: "Loading" }) }: { rows?: number; label?: string }) {
  const count = Math.max(1, Math.min(12, Math.round(rows)));
  return (
    <div data-slot="rows-skeleton" role="status" aria-label={label} className="flex flex-col overflow-hidden rounded-[var(--settings-card-radius)] border border-settings-card-border bg-settings-card">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} data-slot="rows-skeleton-row" className="flex min-h-[60px] items-center px-4 py-3">
          <div className="w-1/3" style={{ opacity: 0, animation: `route-skeleton-in 0s linear ${ROUTE_SKELETON_DELAY_MS}ms forwards` }}><Skeleton shape="line" /></div>
        </div>
      ))}
    </div>
  );
}
