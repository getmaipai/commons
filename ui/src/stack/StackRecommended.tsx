// STACK-MODELS-PAGE-01. "Use the recommended setup": the Stack works out the best model for every level that fits this computer, and which
// features to switch on. The sheet opens with a preview (a dry run: nothing is written), says what would change in plain words, and only
// then applies it. It never removes anything.
import { useEffect, useState } from "react";
import { Button } from "@/kit/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/kit/ui/sheet";
import { Skeleton } from "@/kit/ui/skeleton";
import { i18n } from "@/kit/i18n";
import type { StackChoicesView, StackRecommendedResult } from "./StackClient";
import { StackFitAllocation } from "./StackFitAllocation";
import { enabledFitFeatures, useFitPreview } from "./StackFitMemory";
import { NoticeLine } from "./StackParts";
import type { Notice } from "./StackParts";
import { labelIndex } from "./stackLogic";
import { gb, levelName } from "./stackWords";
import type { StackChoicesState } from "./useStackChoices";
import { useIsPhone } from "./StackCategorySheet";

function sizeOf(view: StackChoicesView, id: string): number | null {
  for (const category of view.categories) {
    const found = category.candidates.find((c) => c.id === id);
    if (found) return found.download_bytes || found.size_bytes;
  }
  return null;
}

export function StackRecommendedSheet({ open, state, view, onClose }: { open: boolean; state: StackChoicesState; view: StackChoicesView; onClose: () => void }) {
  const phone = useIsPhone();
  const [preview, setPreview] = useState<StackRecommendedResult | null>(null);
  const [applied, setApplied] = useState<StackRecommendedResult | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [loading, setLoading] = useState(false);
  const { previewRecommended } = state;
  const fit = useFitPreview(state, enabledFitFeatures(view), open);
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setPreview(null); setApplied(null); setNotice(null); setLoading(true);
    void previewRecommended().then((outcome) => {
      if (cancelled) return;
      setLoading(false);
      if (outcome.ok) setPreview(outcome.value);
      else setNotice({ kind: "error", text: outcome.message });
    });
    return () => { cancelled = true; };
  }, [open, previewRecommended]);

  const labels = labelIndex(view.categories);
  const labelOf = (id: string) => labels.get(id) ?? id;
  const featureOf = (id: string) => view.categories.find((c) => c.id === id)?.label ?? id;
  const shown = applied ?? preview;
  const nothing = shown !== null && shown.changed.length === 0 && shown.installs.length === 0;
  const busy = state.busy.has("recommended");
  async function apply() {
    const outcome = await state.applyRecommended();
    if (outcome.ok) {
      setApplied(outcome.value);
      setNotice({ kind: "ok", text: outcome.value.installs.length > 0
        ? i18n._({ id: "ui.The recommended setup is saved. {count, plural, one {# download has} other {# downloads have}} started.", message: "The recommended setup is saved. {count, plural, one {# download has} other {# downloads have}} started.", values: { count: outcome.value.installs.length } })
        : i18n._({ id: "ui.The recommended setup is saved.", message: "The recommended setup is saved." }) });
    } else setNotice({ kind: "error", text: outcome.message });
  }

  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side={phone ? "bottom" : "right"} className="gap-0 overflow-y-auto sm:max-w-xl" aria-describedby={undefined}>
        <SheetHeader className="gap-2">
          <SheetTitle>{i18n._({ id: "ui.Recommended setup", message: "Recommended setup" })}</SheetTitle>
          <SheetDescription>{i18n._({ id: "ui.The best model for each feature that fits this computer. Nothing is removed.", message: "The best model for each feature that fits this computer. Nothing is removed." })}</SheetDescription>
          <NoticeLine notice={notice} />
        </SheetHeader>
        <div className="flex flex-col gap-5 px-4 pb-4">
          {loading && <div className="flex flex-col gap-2" aria-busy="true"><Skeleton className="h-10 w-full rounded-xl" /><Skeleton className="h-10 w-full rounded-xl" /></div>}
          {shown && (
            <>
              {fit && <StackFitAllocation fit={fit} featureLabel={featureOf} />}
              {nothing && <p>{i18n._({ id: "ui.Nothing would change. Your setup already matches the recommendation.", message: "Nothing would change. Your setup already matches the recommendation." })}</p>}
              {shown.changed.length > 0 && (
                <section aria-labelledby="rec-changes" className="flex flex-col gap-1.5">
                  <h3 id="rec-changes" className="text-base font-semibold">{applied ? i18n._({ id: "ui.What changed", message: "What changed" }) : i18n._({ id: "ui.What would change", message: "What would change" })}</h3>
                  <ul className="flex flex-col gap-1 text-sm">
                    {shown.changed.map((change) => {
                      const category = view.categories.find((c) => c.id === change.category);
                      const level = category && !category.tiered ? "" : ` ${levelName(change.tier)}`;
                      return <li key={`${change.category}:${change.tier}`}><span className="font-medium">{featureOf(change.category)}{level}:</span> {change.from ? i18n._({ id: "ui.{from} becomes {to}", message: "{from} becomes {to}", values: { from: labelOf(change.from), to: labelOf(change.to) } }) : i18n._({ id: "ui.Will use {to}", message: "Will use {to}", values: { to: labelOf(change.to) } })}</li>;
                    })}
                  </ul>
                </section>
              )}
              {shown.installs.length > 0 && <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.{count, plural, one {# download} other {# downloads}} {started, select, yes {started} other {will start}}, {size} in all.", message: "{count, plural, one {# download} other {# downloads}} {started, select, yes {started} other {will start}}, {size} in all.", values: { count: shown.installs.length, started: applied ? "yes" : "no", size: gb(shown.installs.reduce((n, install) => n + (sizeOf(view, install.model) ?? 0), 0)) } })}</p>}
              {shown.needs_licence.length > 0 && <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Needs your OK first: {models}.", message: "Needs your OK first: {models}.", values: { models: shown.needs_licence.map((m) => m.label || labelOf(m.id)).join(", ") } })}</p>}
            </>
          )}
        </div>
        <SheetFooter className="flex-row flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>{applied ? i18n._({ id: "ui.Done", message: "Done" }) : i18n._({ id: "ui.Not now", message: "Not now" })}</Button>
          {!applied && <Button disabled={busy || loading || !preview || nothing} onClick={() => { void apply(); }}>{busy ? i18n._({ id: "ui.Applying", message: "Applying" }) : i18n._({ id: "ui.Use the recommended setup", message: "Use the recommended setup" })}</Button>}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
