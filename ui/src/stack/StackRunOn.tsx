// RUN-ON-01. "Run on": which kind of device a feature must use (Automatic, Internal GPU, External GPU, Processor). One choice per feature, set in the
// feature panel's Location tab beside the disk choice; the Memory for AI card shows the result read-only. The Stack decides what fits and what is offered
// (`run_on` in the fit solver preview); this only draws it and sends the choice.
import { useEffect, useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/kit/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/kit/ui/select";
import { i18n } from "@/kit/i18n";
import type { StackRunOn } from "./StackClient";
import { NoticeLine } from "./StackParts";
import type { Notice } from "./StackParts";
import type { StackChoicesState } from "./useStackChoices";

/** The choice box. For a critical feature, choosing the external card first asks for the person's yes: the feature stops whenever the card is unplugged. */
export function StackRunOnSelect({ label, row, busy, onChange }: { label: string; row: StackRunOn; busy?: boolean; onChange: (value: string, acknowledged: boolean) => void }) {
  const [asking, setAsking] = useState(false);
  const id = `run-on-${row.feature}`;
  const choose = (value: string) => {
    if (value === row.value) return;
    if (row.critical && value === "external") { setAsking(true); return; }
    onChange(value, false);
  };
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">{i18n._({ id: "ui.Run on", message: "Run on" })}</label>
      <Select value={row.value} onValueChange={choose} disabled={busy}>
        <SelectTrigger id={id} className="min-w-56 max-w-full"><SelectValue /></SelectTrigger>
        <SelectContent>{row.options.map((option) => <SelectItem key={option.value} value={option.value}>{option.value === "auto" ? i18n._({ id: "ui.Automatic", message: "Automatic" }) : option.label}</SelectItem>)}</SelectContent>
      </Select>
      {row.unmet && <p className="text-sm text-status-warning" role="status" data-testid={`run-on-unmet-${row.feature}`}>{row.unmet.reason}</p>}
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{i18n._({ id: "ui.{feature} on the external GPU", message: "{feature} on the external GPU", values: { feature: label } })}</AlertDialogTitle>
            <AlertDialogDescription>{i18n._({ id: "ui.{feature} will run on the external GPU. If it is unplugged, {feature} stops until it is plugged back in. Keep {feature} running anyway?", message: "{feature} will run on the external GPU. If it is unplugged, {feature} stops until it is plugged back in. Keep {feature} running anyway?", values: { feature: label } })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{i18n._({ id: "ui.Keep Automatic", message: "Keep Automatic" })}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setAsking(false); onChange("external", true); }}>{i18n._({ id: "ui.Run on external GPU", message: "Run on external GPU" })}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** The Location tab's Run on part: reads this feature's row from the fit solver and stores a change. Renders nothing when the Stack does not plan this feature. */
export function StackRunOnSection({ featureId, state }: { featureId: string; state: StackChoicesState }) {
  const [row, setRow] = useState<StackRunOn | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const { previewFit, fitStamp } = state;
  useEffect(() => {
    let live = true;
    void previewFit([featureId]).then((outcome) => { if (live && outcome.ok) setRow(outcome.value.run_on?.find((entry) => entry.feature === featureId) ?? null); });
    return () => { live = false; };
  }, [featureId, previewFit, fitStamp]);
  if (!row) return null;
  const label = state.categories.find((c) => c.id === featureId)?.label ?? row.label;
  return (
    <section className="flex flex-col gap-2" aria-label={i18n._({ id: "ui.Run on", message: "Run on" })} data-testid="run-on-section">
      <StackRunOnSelect label={label} row={row} busy={state.busy.has(`runon:${row.role}`)} onChange={(value, acknowledged) => {
        void state.setRunOn(row.role, { run_on: value, ...(acknowledged ? { acknowledge_unplug_risk: true } : {}) }).then((outcome) => {
          setNotice(outcome.ok ? { kind: "ok", text: outcome.value.unmet ? outcome.value.unmet.reason : i18n._({ id: "ui.{feature} will run where you chose.", message: "{feature} will run where you chose.", values: { feature: label } }) } : { kind: "error", text: outcome.message });
        });
      }} />
      <NoticeLine notice={notice} onDismiss={() => setNotice(null)} />
      <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Automatic lets the Stack choose the best place. If your choice cannot be kept, the feature moves and this page says why.", message: "Automatic lets the Stack choose the best place. If your choice cannot be kept, the feature moves and this page says why." })}</p>
    </section>
  );
}
