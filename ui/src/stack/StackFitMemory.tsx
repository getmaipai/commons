// FIT-SOLVER-06. The memory card on the AI and models page: where the memory goes for the features that are switched on. It asks the Stack's
// fit solver (preview only, nothing is changed) every time a feature is switched on or off, so a person sees the room left before deciding.
import { useEffect, useMemo, useRef, useState } from "react";
import { i18n } from "@/kit/i18n";
import { Skeleton } from "@/kit/ui/skeleton";
import type { StackChoicesView, StackFitView } from "./StackClient";
import { StackFitAllocation } from "./StackFitAllocation";
import type { StackChoicesState } from "./useStackChoices";

/** The features the fit solver plans for, in the Stack's order. Any other feature on the page is left out of the request. */
export const FIT_FEATURES = ["chat", "stt", "voice", "embeddings", "wakeword", "vision", "pictures", "video", "music"] as const;

/** The switched-on features of this page, for the preview request. */
export function enabledFitFeatures(view: StackChoicesView): string[] {
  return view.categories.filter((c) => (FIT_FEATURES as readonly string[]).includes(c.id) && c.role_enabled !== false).map((c) => c.id);
}

/** The preview for a set of features, kept current as the set changes; a slow earlier answer never replaces a newer one. */
export function useFitPreview(state: StackChoicesState, features: string[], enabled = true): StackFitView | null {
  const [fit, setFit] = useState<StackFitView | null>(null);
  const latest = useRef(0);
  const key = features.join(",");
  const { previewFit, hasFitPreview, fitStamp } = state;
  useEffect(() => {
    if (!enabled || !hasFitPreview) return;
    const mine = ++latest.current;
    void previewFit(key ? key.split(",") : []).then((outcome) => { if (mine === latest.current && outcome.ok) setFit(outcome.value); });
  }, [enabled, hasFitPreview, previewFit, key, fitStamp]);
  return hasFitPreview ? fit : null;
}

export function StackFitMemory({ state, view, onChangeRunOn }: { state: StackChoicesState; view: StackChoicesView; onChangeRunOn?: (feature: string) => void }) {
  const features = useMemo(() => enabledFitFeatures(view), [view]);
  const fit = useFitPreview(state, features);
  const labels = (id: string): string => view.categories.find((c) => c.id === id)?.label ?? id;
  if (!state.hasFitPreview) return null;
  return (
    <section aria-labelledby="fit-memory-heading" data-testid="fit-memory" className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 sm:p-5">
      <h3 id="fit-memory-heading" className="text-base font-semibold">{i18n._({ id: "ui.Memory for AI", message: "Memory for AI" })}</h3>
      {fit ? <StackFitAllocation fit={fit} featureLabel={labels} onChangeRunOn={onChangeRunOn} /> : <div aria-busy="true" className="flex flex-col gap-2"><Skeleton className="h-5 w-full rounded-full" /><Skeleton className="h-5 w-2/3 rounded-full" /></div>}
    </section>
  );
}
