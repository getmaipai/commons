// The Stack admin account screen: change the admin password. It takes a `StackClient` (its optional `account`), never `fetch`, and is mounted by the
// Stack admin page through `screens.json`; the host's shell supplies the page title and question. A host without `account` (Home) sees a plain line.
// The password never leaves the form: it is sent once, cleared at once, and never shown in a notice.
import { useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { Input } from "@/kit/ui/input";
import { Label } from "@/kit/ui/label";
import { i18n } from "@/kit/i18n";
import { sentenceOf } from "./StackClient";
import type { StackClient } from "./StackClient";
import { NoticeLine } from "./StackParts";
import type { Notice } from "./StackParts";

/** The Stack's own minimum (`adminAuth.ts`, 8 characters). */
export const STACK_MIN_PASSWORD = 8;

/** What is wrong with the three fields before anything is sent, as a sentence that says the fix; `null` when they are fine. */
export function passwordProblem(current: string, next: string, confirm: string): string | null {
  if (!current) return i18n._({ id: "ui.Type your current password first.", message: "Type your current password first." });
  if (next.length < STACK_MIN_PASSWORD) return i18n._({ id: "ui.The new password needs at least 8 characters. Choose a longer one.", message: "The new password needs at least 8 characters. Choose a longer one." });
  if (next !== confirm) return i18n._({ id: "ui.The two new passwords are different. Type the same one in both boxes.", message: "The two new passwords are different. Type the same one in both boxes." });
  if (next === current) return i18n._({ id: "ui.The new password is the same as the current one. Choose a different one.", message: "The new password is the same as the current one. Choose a different one." });
  return null;
}

export function StackAccountPage({ client }: { client: StackClient }) {
  const account = client.account;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  if (!account) return <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.The admin password is changed on the Stack's own admin page, not here.", message: "The admin password is changed on the Stack's own admin page, not here." })}</p>;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const problem = passwordProblem(current, next, confirm);
    if (problem) { setNotice({ kind: "error", text: problem }); return; }
    setBusy(true); setNotice(null);
    try {
      await account!.changePassword(current, next);
      setCurrent(""); setNext(""); setConfirm("");
      setNotice({ kind: "ok", text: i18n._({ id: "ui.Password changed. Every other browser or device that was signed in has been signed out. This one stays signed in.", message: "Password changed. Every other browser or device that was signed in has been signed out. This one stays signed in." }) });
    } catch (cause) {
      setNotice({ kind: "error", text: sentenceOf(cause, i18n._({ id: "ui.The password was not changed. Check your connection and try again.", message: "The password was not changed. Check your connection and try again." })) });
    } finally { setBusy(false); }
  }

  const field = (id: string, label: string, value: string, set: (v: string) => void, autoComplete: string, hint?: string) => (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="password" value={value} autoComplete={autoComplete} disabled={busy} onChange={(e) => { set(e.target.value); if (notice) setNotice(null); }} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-base font-semibold">{i18n._({ id: "ui.Change admin password", message: "Change admin password" })}</h3>
        <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Changing it signs out every other browser and device. If you forget it, a command on this computer resets it.", message: "Changing it signs out every other browser and device. If you forget it, a command on this computer resets it." })}</p>
      </div>
      <Card className="max-w-md gap-0 py-0">
        <form className="flex min-w-0 flex-col gap-4 p-4" onSubmit={submit} aria-label={i18n._({ id: "ui.Change admin password", message: "Change admin password" })}>
          {field("stack-pw-current", i18n._({ id: "ui.Current password", message: "Current password" }), current, setCurrent, "current-password")}
          {field("stack-pw-new", i18n._({ id: "ui.New password", message: "New password" }), next, setNext, "new-password", i18n._({ id: "ui.At least 8 characters.", message: "At least 8 characters." }))}
          {field("stack-pw-confirm", i18n._({ id: "ui.Type the new password again", message: "Type the new password again" }), confirm, setConfirm, "new-password")}
          <NoticeLine notice={notice} onDismiss={() => setNotice(null)} />
          <div><Button type="submit" disabled={busy}>{busy ? i18n._({ id: "ui.Changing…", message: "Changing…" }) : i18n._({ id: "ui.Change password", message: "Change password" })}</Button></div>
        </form>
      </Card>
    </div>
  );
}
