// GATED-DL-01. Shown on the models page the moment a download is refused because the file is gated: one dialog asks for the Hugging Face access
// token, saves it through the Stack (stored encrypted on this computer, used only for Hugging Face) and the Stack starts the same downloads again.
// The token lives only in this field: it is sent once, cleared at once, and never shown in a sentence.
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/kit/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/kit/ui/dialog";
import { Input } from "@/kit/ui/input";
import { Label } from "@/kit/ui/label";
import { i18n } from "@/kit/i18n";
import { sentenceOf } from "./StackClient";
import type { StackClient, StackGatedDownload } from "./StackClient";

/** Where a person makes a Hugging Face access token. Opened only when they click the link. */
export const HF_TOKEN_PAGE = "https://huggingface.co/settings/tokens";

export function StackNeedsToken({ client, pollMs = 2000 }: { client: StackClient; pollMs?: number }) {
  const api = client.downloadToken;
  const [gated, setGated] = useState<StackGatedDownload[]>([]);
  const [dismissed, setDismissed] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    if (!api) return;
    try { setGated((await api.gated()).gated); } catch { /* the page's own read shows a failure; this dialog just stays closed */ }
  }, [api]);
  useEffect(() => {
    void refresh();
    const unsubscribe = client.subscribe?.(() => { void refresh(); });
    const timer = pollMs > 0 ? window.setInterval(() => { void refresh(); }, pollMs) : null;
    return () => { unsubscribe?.(); if (timer !== null) window.clearInterval(timer); };
  }, [client, pollMs, refresh]);
  if (!api) return null;
  const key = gated.map((item) => item.id).sort().join(",");
  const open = gated.length > 0 && dismissed !== key;
  const first = gated[0];
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!api || busy) return;
    if (!token.trim()) { setError(i18n._({ id: "ui.Paste the access token first.", message: "Paste the access token first." })); return; }
    setBusy(true); setError("");
    try { await api.saveToken(token.trim()); setToken(""); setGated([]); void refresh(); }
    catch (cause) { setError(sentenceOf(cause, i18n._({ id: "ui.The token could not be saved. Try again.", message: "The token could not be saved. Try again." }))); }
    finally { setBusy(false); }
  }
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) { setDismissed(key); setToken(""); setError(""); } }}>
      <DialogContent>
        <form className="flex min-w-0 flex-col gap-4" onSubmit={save} aria-label={i18n._({ id: "ui.Hugging Face access token", message: "Hugging Face access token" })}>
          <DialogHeader>
            <DialogTitle>{i18n._({ id: "ui.This download needs a Hugging Face token", message: "This download needs a Hugging Face token" })}</DialogTitle>
            <DialogDescription>{first?.message ?? ""}</DialogDescription>
          </DialogHeader>
          {gated.length > 1 && <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Waiting: {names}", message: "Waiting: {names}", values: { names: gated.map((item) => item.label).join(", ") } })}</p>}
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="stack-hf-token">{i18n._({ id: "ui.Access token", message: "Access token" })}</Label>
            <Input id="stack-hf-token" type="password" autoComplete="off" value={token} disabled={busy} onChange={(e) => { setToken(e.target.value); if (error) setError(""); }} />
            <a href={HF_TOKEN_PAGE} target="_blank" rel="noopener noreferrer" className="w-fit text-sm underline-offset-4 hover:underline">{i18n._({ id: "ui.Make a token on Hugging Face", message: "Make a token on Hugging Face" })}</a>
            <p className="text-xs text-muted-foreground">{i18n._({ id: "ui.The token is stored on this computer, encrypted, and used only to download from Hugging Face.", message: "The token is stored on this computer, encrypted, and used only to download from Hugging Face." })}</p>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => { setDismissed(key); setToken(""); setError(""); }}>{i18n._({ id: "ui.Not now", message: "Not now" })}</Button>
            <Button type="submit" disabled={busy}>{i18n._({ id: "ui.Save and download", message: "Save and download" })}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
