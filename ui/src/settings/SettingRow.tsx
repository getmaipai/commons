import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { MergedSetting } from "@/kit/settings/groupSettings";
import { i18n } from "@/kit/i18n";
import { Button } from "../dashboard/components/ui/button";
import { Input } from "../dashboard/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "../dashboard/components/ui/item";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../dashboard/components/ui/select";
import { Switch } from "../dashboard/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../dashboard/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../dashboard/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "../dashboard/components/ui/radio-group";
import { localeDisplayName, middleEllipsis, titleCaseOption } from "./optionLabels";
import { HitField } from "./HitField";
import { PersonMultiSelect, type PersonOption } from "./PersonMultiSelect";
import { OptionMultiSelect } from "./OptionMultiSelect";
import { LocationField, type PlaceAdapter } from "./LocationField";

// A code review (2026-09-06) found the generic write-only secret flow made
// `voice.hf_token` writable a SECOND way: that key already has its own
// dedicated section because saving it has to restart the already-running
// pocket-tts process, which the generic PUT has no hook for. Every other
// secret key has no such conflict, so this stays a narrow, named
// exception rather than a broader mechanism nothing else needs yet.
const SECRETS_WITH_DEDICATED_FLOWS = new Set(["voice.hf_token"]);

/** The per-key hook a host passes to run something before a write: return
 * `true` to let the write go ahead, or a sentence to refuse it (shown
 * under the row, nothing is written). Home uses it to ask the browser for
 * alert permission before `notifications.browser.enabled` turns on. */
export type BeforeChange = (key: string, value: unknown) => true | string | Promise<true | string>;

export interface SettingRowProps {
  setting: MergedSetting;
  /** Resolves true if the write landed, false if the backend rejected it
   * (below a key's min, a stale write, etc.) - the draft reverts on false,
   * since resolved.value won't have changed for the resync effect to catch. */
  onChange: (value: unknown) => Promise<boolean>;
  onReset: () => void;
  disabled?: boolean;
  /** The signed-in viewer's own id, dropped from a person multi-select's
   * option list. Unused by every other selector. */
  selfPersonId?: string;
  /** The household roster for a person multi-select; omitted, the control
   * reads `GET /api/people` itself. */
  people?: readonly PersonOption[];
  /** Runtime options for a scalar select whose spec range names
   * `options_from`; keyed by that source id. */
  optionsFrom?: Readonly<Record<string, readonly { value: string; label: string }[]>>;
  beforeChange?: BeforeChange;
  /** The host's place calls for a `location` selector (search, save, rename,
   * and the browser prompt behind the "Use current location" button).
   * Omitted: a location row shows the not-supported line. */
  places?: PlaceAdapter;
  /** A short plain line under the row's help text, such as a summary
   * ("Large + 2 changes"). Additive: absent, nothing is drawn. */
  note?: string;
  /** The plain reason this row cannot change for the viewer ("Set by Jordan.
   * Ask them to change it."). Present: the control is disabled, the reason is
   * shown under the row and the row's own reset is hidden. */
  lockedReason?: string;
  /** One extra link-style button under the row (such as "Back to Large");
   * pressing it calls `onPress`. Absent: no button. */
  action?: { label: string; onPress: () => void };
  /** Draw "Reset to default" under a changed value. Off by default (owner ruling SETTINGS-LOOK-01: ordinary rows carry no reset, as in ChatGPT's settings); a secret always keeps it, since that is how a stored secret is cleared. The Changed view passes true. */
  showReset?: boolean;
  /** The plain-words reason this row's last save was rejected. Present: drawn under the row as `role="alert"` and linked to the control by `aria-describedby`. The host clears it by passing nothing. Additive: absent, nothing is drawn. */
  error?: string;
  /** Called when the person starts a new edit, so the host can clear `error`. */
  onEdit?: () => void;
  /** Put the write-only secret editor in a dialog instead of inline. */
  secretInDialog?: boolean;
}

/** One settings row: the title and helper text on the left, the control for
 * this key's selector on the right, a reset action when the value differs
 * from its default. Drawn as the kit's `Item size="setting"`; it goes
 * inside an `ItemGroup variant="card"` (see SettingsRenderer). A secret
 * never shows its value, only Set or Not set. */
export function SettingRow({ setting, onChange, onReset, disabled: disabledProp, selfPersonId, people, optionsFrom, places, beforeChange, note: summary, lockedReason, action, showReset = false, error, onEdit, secretInDialog = false }: SettingRowProps) {
  const disabled = disabledProp || Boolean(lockedReason);
  const { def, resolved } = setting;
  const displayScale = (def as typeof def & { display_scale?: number }).display_scale ?? 1;
  const displayValue = typeof resolved.value === "number" && displayScale !== 1 ? resolved.value / displayScale : resolved.value;
  const titleId = useId();
  const [draft, setDraft] = useState<string>(String(displayValue ?? ""));
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const editorRef = useRef<HTMLInputElement>(null);
  const canReset = resolved.source === "user" && !lockedReason && (showReset || def.secret);

  // The write-only secret flow. `secretEditing` reveals a masked input; the
  // value is never read back from the server (CLAUDE.md > Credentials:
  // "never logged, never returned"), so there is no previous value to
  // restore on a rejected write - the typed draft just stays for another
  // try. Clearing reuses the row's "Reset to default" (every secret key's
  // default is "").
  const [secretEditing, setSecretEditing] = useState(false);
  const [secretDraft, setSecretDraft] = useState("");
  const [secretSaving, setSecretSaving] = useState(false);
  function closeSecretEditor() { if (secretSaving) return; setSecretDraft(""); setSecretEditing(false); }
  const [confirmingOff, setConfirmingOff] = useState(false);
  const [choiceOpen, setChoiceOpen] = useState(false);
  const [choiceDraft, setChoiceDraft] = useState(String(resolved.value ?? ""));

  // Every write, from any control, goes through here so the host's
  // per-key hook sees it and a refusal never reaches the server.
  async function write(value: unknown): Promise<boolean> {
    setNote(null);
    onEdit?.();
    if (beforeChange) {
      const verdict = await beforeChange(def.key, value);
      if (verdict !== true) {
        setNote(verdict);
        return false;
      }
    }
    return onChange(value);
  }

  async function reset(): Promise<void> {
    if (beforeChange && (def.key === "network.hub_port" || def.key === "network.lan_exposure")) {
      const verdict = await beforeChange(def.key, def.default);
      if (verdict !== true) {
        setNote(verdict);
        return;
      }
    }
    onReset();
  }

  async function commitSecret() {
    if (!secretDraft) return;
    setSecretSaving(true);
    const ok = await write(secretDraft);
    setSecretSaving(false);
    if (ok) {
      setSecretDraft("");
      setSecretEditing(false);
    }
  }

  // Opening the inline editor puts the cursor in it.
  useEffect(() => {
    if (editing) editorRef.current?.focus();
  }, [editing]);

  // The rejected-save line is linked to the row's control by aria-describedby.
  const errorId = `${titleId}-error`;
  useEffect(() => {
    const control = document.getElementById(`setting-${def.key}`)?.querySelector<HTMLElement>("[data-slot=item-actions] input, [data-slot=item-actions] button, [data-slot=item-actions] [role=switch], [data-slot=item-actions] [role=combobox]");
    if (!control || !error) return;
    const before = control.getAttribute("aria-describedby");
    control.setAttribute("aria-describedby", before ? `${before} ${errorId}` : errorId);
    return () => {
      if (before) control.setAttribute("aria-describedby", before);
      else control.removeAttribute("aria-describedby");
    };
  }, [error, errorId, def.key]);

  // `draft` re-syncs only when the resolved value itself changes (a reset,
  // a reload, our own commit echoing back), never mid-keystroke.
  useEffect(() => {
    setDraft(String(displayValue ?? ""));
  }, [resolved.value, displayValue]);

  // Two bugs a code review (2026-09-04) found: `Number("")` is 0, so
  // clearing and blurring silently committed 0 (a trimmed empty string
  // now reverts without calling onChange); and a rejected write left the
  // invalid draft on screen (commitDraft reverts it on a false result).
  async function commitDraft(): Promise<boolean> {
    const trimmed = draft.trim();
    if (trimmed === "") {
      setDraft(String(displayValue ?? ""));
      return false;
    }
    let value: unknown = trimmed;
    if (def.selector === "number") {
      const n = Number(trimmed);
      if (Number.isNaN(n)) {
        setDraft(String(displayValue ?? ""));
        return false;
      }
      value = n * displayScale;
    }
    const ok = await write(value);
      if (!ok) setDraft(String(displayValue ?? ""));
    return ok;
  }

  let control: ReactNode;
  let rowSummary = summary ?? (displayScale !== 1 ? (resolved.value == null || resolved.value === 0 ? i18n._({ id: "ui.Not set", message: "Not set" }) : `${displayValue} GB`) : undefined);
  if (resolved.secret && SECRETS_WITH_DEDICATED_FLOWS.has(def.key)) {
    control = <span className="text-sm text-settings-helper">{resolved.isSet ? i18n._({ id: "ui.Set", message: "Set" }) : i18n._({ id: "ui.Not set", message: "Not set" })}</span>;
  } else if (resolved.secret && secretInDialog) {
    control = <><span className="text-sm text-settings-helper">{resolved.isSet ? i18n._({ id: "ui.Set", message: "Set" }) : i18n._({ id: "ui.Not set", message: "Not set" })}</span><Button type="button" size="row" variant="secondary" disabled={disabled} aria-describedby={titleId} onClick={() => setSecretEditing(true)}>{resolved.isSet ? i18n._({ id: "ui.Change", message: "Change" }) : i18n._({ id: "ui.Set (verb)", message: "Set" })}</Button><Dialog open={secretEditing} onOpenChange={(open) => { if (!open) closeSecretEditor(); }}><DialogContent><DialogHeader><DialogTitle>{def.label}</DialogTitle>{def.help ? <DialogDescription>{def.help}</DialogDescription> : null}</DialogHeader><Input size="row" type="password" placeholder={i18n._({ id: "ui.Paste the new value", message: "Paste the new value" })} value={secretDraft} disabled={secretSaving} onChange={(e) => setSecretDraft(e.target.value)} aria-label={def.label} autoComplete="off" /><DialogFooter><Button type="button" variant="outline" size="row" disabled={secretSaving} onClick={closeSecretEditor}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button><Button type="button" size="row" disabled={secretSaving || !secretDraft} onClick={commitSecret}>{secretSaving ? i18n._({ id: "ui.Saving…", message: "Saving…" }) : i18n._({ id: "ui.Save", message: "Save" })}</Button></DialogFooter></DialogContent></Dialog></>;
  } else if (resolved.secret) {
    control = secretEditing ? <><HitField pad={10}><Input size="row" type="password" className="w-56" placeholder={i18n._({ id: "ui.Paste the new value", message: "Paste the new value" })} value={secretDraft} disabled={secretSaving} onChange={(e) => setSecretDraft(e.target.value)} aria-label={def.label} autoComplete="off" /></HitField><Button type="button" size="row" disabled={secretSaving || !secretDraft} onClick={commitSecret}>{secretSaving ? i18n._({ id: "ui.Saving…", message: "Saving…" }) : i18n._({ id: "ui.Save", message: "Save" })}</Button><Button type="button" size="row" variant="secondary" disabled={secretSaving} onClick={() => { setSecretDraft(""); setSecretEditing(false); }}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button></> : <><span className="text-sm text-settings-helper">{resolved.isSet ? i18n._({ id: "ui.Set", message: "Set" }) : i18n._({ id: "ui.Not set", message: "Not set" })}</span><Button type="button" size="row" variant="secondary" disabled={disabled} aria-describedby={titleId} onClick={() => setSecretEditing(true)}>{resolved.isSet ? i18n._({ id: "ui.Change", message: "Change" }) : i18n._({ id: "ui.Set (verb)", message: "Set" })}</Button></>;
  } else if (def.selector === "boolean") {
    const confirmOff = (def as typeof def & { confirm_off?: { title: string; body: string; action: string } }).confirm_off;
    control = (
      <>
        <Switch size="md" checked={Boolean(resolved.value)} onCheckedChange={(v) => {
          if (confirmOff && resolved.value && !v) setConfirmingOff(true);
          else void write(v);
        }} disabled={disabled} aria-label={def.label} />
        {confirmOff ? <AlertDialog open={confirmingOff} onOpenChange={setConfirmingOff}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{confirmOff.title}</AlertDialogTitle>
              <AlertDialogDescription>{confirmOff.body}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</AlertDialogCancel>
              <AlertDialogAction onClick={() => { setConfirmingOff(false); void write(false); }}>{confirmOff.action}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog> : null}
      </>
    );
  } else if (def.selector === "select" && (def.range as { multiple?: boolean } | undefined)?.multiple) {
    // A select with `range.multiple` is a chips Combobox; names come from the spec's
    // `copy.option_labels`, falling back to the title-cased id. The value is an array.
    control = (
      <OptionMultiSelect
        value={Array.isArray(resolved.value) ? (resolved.value as string[]) : []}
        options={(def.range as { options?: string[] } | undefined)?.options ?? []}
        labels={(def.copy as { option_labels?: Record<string, string> } | undefined)?.option_labels}
        onValueChange={(ids) => void write(ids)}
        disabled={disabled}
        ariaLabel={def.label}
      />
    );
  } else if (def.selector === "select") {
    const range = def.range as { options?: string[]; options_from?: string } | undefined;
    const source = range?.options_from;
    const runtimeOptions = source ? optionsFrom?.[source] : undefined;
    const unavailable = Boolean(source && !runtimeOptions);
    const current = String(resolved.value ?? "");
    const options = source
      ? [...(runtimeOptions ?? []), ...((runtimeOptions ?? []).some((option) => option.value === current) || !current ? [] : [{ value: current, label: current }])]
      : (range?.options ?? []).map((option) => ({ value: option, label: option }));
    const getLabel = def.key === "household.locale" ? localeDisplayName : titleCaseOption;
    const selectItems = options.map((option) => ({
      ...option,
      label: source ? option.label : getLabel(option.value),
    }));
    if (selectItems.length > 4) {
      const selectedLabel = selectItems.find((option) => option.value === current)?.label ?? current;
      control = (
        <>
          <span className="text-sm text-settings-helper">{selectedLabel}</span>
          <Button type="button" variant="outline" size="row" disabled={disabled || unavailable} aria-label={i18n._({ id: "ui.Change {label}", message: "Change {label}", values: { label: def.label } })} onClick={() => { setChoiceDraft(current); setChoiceOpen(true); }}>{i18n._({ id: "ui.Change", message: "Change" })}</Button>
          <Dialog open={choiceOpen} onOpenChange={setChoiceOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{def.label}</DialogTitle>
                {def.help ? <DialogDescription>{def.help}</DialogDescription> : null}
              </DialogHeader>
              <RadioGroup value={choiceDraft} onValueChange={setChoiceDraft} aria-label={def.label}>
                {selectItems.map((option) => <label key={option.value} className="flex items-center gap-3 rounded-md border border-border p-3 text-sm">
                  <RadioGroupItem value={option.value} />
                  <span>{option.label}</span>
                </label>)}
              </RadioGroup>
              <DialogFooter>
                <Button type="button" variant="outline" size="row" onClick={() => setChoiceOpen(false)}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button>
                <Button type="button" size="row" onClick={async () => { const ok = await write(choiceDraft); if (ok) setChoiceOpen(false); }}>{i18n._({ id: "ui.Save", message: "Save" })}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      );
    } else control = (
      <Select
        value={current}
        onValueChange={(v) => {
          if (v != null) void write(v);
        }}
        items={selectItems}
        disabled={disabled || unavailable}
      >
        <SelectTrigger size="row" className="max-w-full min-w-0 *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate" aria-label={def.label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {selectItems.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
    if (unavailable && options.length > 0) rowSummary = i18n._({ id: "ui.Options are not available here.", message: "Options are not available here." });
  } else if (def.selector === "number") {
    const range = def.range as { min?: number; max?: number } | undefined;
    control = (
      <HitField pad={10}><Input
        size="row"
        type="number"
        className="w-28"
        min={range?.min == null ? undefined : range.min / displayScale}
        max={range?.max == null ? undefined : range.max / displayScale}
        step={displayScale === 1 ? undefined : "any"}
        value={draft}
        disabled={disabled}
        onChange={(e) => { setDraft(e.target.value); onEdit?.(); }}
        onBlur={() => void commitDraft()}
        aria-label={def.label}
      /></HitField>
    );
  } else if (def.selector === "time") {
    control = (
      <>
        <HitField pad={10}><Input size="row" type="time" className="w-32" value={String(resolved.value ?? "")} disabled={disabled} onChange={(e) => {
            // A half-typed or cleared time is not a value: only a complete
            // HH:MM is written; "Use household hours" is the way back.
            if (e.target.value) void write(e.target.value);
          }}
          aria-label={def.label}
        /></HitField>
        {resolved.value == null ? (
          <>
            <span className="text-sm text-settings-helper">{i18n._({ id: "ui.Inheriting household hours", message: "Inheriting household hours" })}</span>
            <Button type="button" variant="link" size="row" onClick={reset} disabled={disabled}>
              {i18n._({ id: "ui.Use household hours", message: "Use household hours" })}
            </Button>
          </>
        ) : null}
      </>
    );
  } else if (def.selector === "text") {
    // Text and URL values read as the value, muted and monospaced with a
    // middle ellipsis, plus a Change button that opens a dialog editor.
    const current = String(resolved.value ?? "");
    control = <><span title={current} className="min-w-0 max-w-full truncate font-mono text-[13px] text-settings-helper">{current ? middleEllipsis(current) : i18n._({ id: "ui.Not set", message: "Not set" })}</span><Button type="button" size="row" variant="secondary" disabled={disabled} aria-describedby={titleId} onClick={() => { setDraft(current); setEditing(true); }}>{i18n._({ id: "ui.Change", message: "Change" })}</Button></>;
  } else if (def.selector === "person" && (def.range as { multiple?: boolean } | undefined)?.multiple) {
    control = (
      <PersonMultiSelect
        value={(resolved.value as string[] | undefined) ?? []}
        onValueChange={(ids) => void write(ids)}
        disabled={disabled}
        excludePersonId={selfPersonId}
        people={people}
        ariaLabel={def.label}
      />
    );
  } else if (def.selector === "location" && places) {
    const range = (def.range ?? {}) as { multiple?: boolean; allow_current?: boolean };
    control = (
      <LocationField
        value={resolved.value}
        multiple={Boolean(range.multiple)}
        allowCurrent={Boolean(range.allow_current)}
        adapter={places}
        onValueChange={(v) => void write(v)}
        disabled={disabled}
        ariaLabel={def.label}
      />
    );
  } else {
    // duration, entity, area, media, and a scalar `person`: typed by the
    // spec's selector vocabulary but with no real registry key yet.
    control = null;
  }

  // A switch is small enough to stay beside the text on a phone; every other
  // control drops under the helper text below `sm` so the text keeps its
  // width and a long value cannot push the row past the screen.
  const stacks = def.selector !== "boolean" || resolved.secret;
  return (
    <Item size="setting" id={`setting-${def.key}`} data-setting-key={def.key} className="flex-wrap sm:flex-nowrap">
      <ItemContent className={stacks ? "basis-full sm:basis-0" : undefined}>
        <ItemTitle id={titleId}>{def.label}</ItemTitle>
        {def.help ? <ItemDescription clamp={false}>{def.help}</ItemDescription> : null}
        {note ? (
          <p role="status" className="text-[13px] leading-4 text-settings-helper">
            {note}
          </p>
        ) : null}
        {rowSummary ? <p data-slot="setting-summary" className="text-[13px] leading-4 text-settings-helper">{rowSummary}</p> : null}
        {error ? <p id={errorId} role="alert" data-slot="setting-error" className="text-[13px] leading-4 text-destructive">{error}</p> : null}
        {lockedReason ? <p data-slot="setting-locked" className="text-[13px] leading-4 text-settings-helper">{lockedReason}</p> : null}
        {action ? (
          <Button type="button" variant="link" size="row" onClick={action.onPress} disabled={disabledProp} className="h-auto w-fit max-w-full justify-start whitespace-normal p-0 text-left text-[13px] leading-4 before:inset-[min(0px,calc((100%-49px)/2))]">
            {action.label}
          </Button>
        ) : null}
        {canReset ? (
          <Button type="button" variant="link" size="row" onClick={reset} disabled={disabled} title={i18n._({ id: "ui.Reset to default", message: "Reset to default" })} className="h-auto w-fit max-w-full justify-start whitespace-normal p-0 text-left text-[13px] leading-4 before:inset-[min(0px,calc((100%-49px)/2))]">
            {i18n._({ id: "ui.Reset to default", message: "Reset to default" })}
          </Button>
        ) : null}
      </ItemContent>
      <ItemActions className={stacks ? "w-full min-w-0 flex-wrap sm:w-auto sm:flex-nowrap" : "min-w-0"}>{control}</ItemActions>
      {def.selector === "text" && !resolved.secret ? <Dialog open={editing} onOpenChange={(open) => { setEditing(open); if (!open) setDraft(String(resolved.value ?? "")); }}><DialogContent><DialogHeader><DialogTitle>{def.label}</DialogTitle>{def.help ? <DialogDescription>{def.help}</DialogDescription> : null}</DialogHeader><Input size="row" value={draft} disabled={disabled} aria-label={def.label} onChange={(e) => { setDraft(e.target.value); onEdit?.(); }} onKeyDown={(e) => { if (e.key === "Escape") { setDraft(String(resolved.value ?? "")); setEditing(false); } }} /><DialogFooter><Button type="button" variant="outline" size="row" onClick={() => setEditing(false)}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button><Button type="button" size="row" disabled={disabled} onClick={async () => { if (await commitDraft()) setEditing(false); }}>{i18n._({ id: "ui.Save", message: "Save" })}</Button></DialogFooter></DialogContent></Dialog> : null}
    </Item>
  );
}
