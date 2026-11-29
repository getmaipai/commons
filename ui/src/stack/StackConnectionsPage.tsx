// CONN-UI-02. The one Connections page: paired Homes, custom MCP servers and the Stack's network routes, as sections of one screen. It takes a `StackClient`
// (its optional `connections` and `egress`), never `fetch`, and is mounted by the Stack admin page and by Home through `screens.json`. The record rows copy
// `StackLorasPage` rows. A secret never reaches the page: an MCP token is named by a reference the Stack keeps, and a Home shows only its key fingerprint.
// `extraSections` lets the host add what only it has (the Stack admin adds the app keys).
import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/kit/ui/dialog";
import { Input } from "@/kit/ui/input";
import { Label } from "@/kit/ui/label";
import { Skeleton } from "@/kit/ui/skeleton";
import { i18n } from "@/kit/i18n";
import { getIcon } from "@/kit/icons";
import { sentenceOf } from "./StackClient";
import type { StackClient, StackConnectionRecord, StackConnectionsClient } from "./StackClient";
import { IconChip, NoticeLine, Pill } from "./StackParts";
import type { Notice } from "./StackParts";
import { StackNetworkRoutes } from "./StackNetworkRoutes";
import type { Tone } from "./stackLogic";

const PlusIcon = getIcon("plus");
const fallback = () => i18n._({ id: "ui.That could not be saved. Try again.", message: "That could not be saved. Try again." });

export interface StackConnectionsExtraSection { id: string; title: string; description?: string; content: ReactNode }

const stateOf = (c: StackConnectionRecord): { word: string; tone: Tone } => {
  switch (c.state) {
    case "connected": return { word: i18n._({ id: "ui.Connected", message: "Connected" }), tone: "ok" };
    case "paused": return { word: i18n._({ id: "ui.Paused", message: "Paused" }), tone: "muted" };
    case "not_seen_lately": return { word: i18n._({ id: "ui.Not seen lately", message: "Not seen lately" }), tone: "warn" };
    default: return { word: i18n._({ id: "ui.Not tested", message: "Not tested" }), tone: "warn" };
  }
};
const reachWord = (c: StackConnectionRecord): string => {
  switch (c.reach) {
    case "this_computer": return i18n._({ id: "ui.On this computer", message: "On this computer" });
    case "home_network": return i18n._({ id: "ui.Over the home network", message: "Over the home network" });
    case "tailscale": return i18n._({ id: "ui.Over your Tailscale network", message: "Over your Tailscale network" });
    case "command": return i18n._({ id: "ui.Runs a command", message: "Runs a command" });
    default: return i18n._({ id: "ui.Reached by address", message: "Reached by address" });
  }
};
const when = (iso: string | null | undefined): string => { if (!iso) return ""; try { return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" } as Intl.DateTimeFormatOptions); } catch { return iso; } };

function AddMcpDialog({ open, connections, onClose, onAdded }: { open: boolean; connections: StackConnectionsClient; onClose: () => void; onAdded: () => void }) {
  const [name, setName] = useState(""); const [kind, setKind] = useState<"command" | "url">("command"); const [value, setValue] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setName(""); setKind("command"); setValue(""); setError(""); } }, [open]);
  async function save() {
    setBusy(true); setError("");
    try {
      const text = value.trim();
      if (kind === "command") { const [command, ...args] = text.split(/\s+/); await connections.addMcp({ name: name.trim(), endpoint: { type: "command", command: command ?? "", ...(args.length ? { args } : {}) } }); }
      else await connections.addMcp({ name: name.trim(), endpoint: { type: "url", url: text } });
      onAdded();
    } catch (cause) { setError(sentenceOf(cause, fallback())); } finally { setBusy(false); }
  }
  return <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{i18n._({ id: "ui.Add an MCP server", message: "Add an MCP server" })}</DialogTitle>
        <DialogDescription>{i18n._({ id: "ui.The Stack keeps the record only. It does not run the server yet.", message: "The Stack keeps the record only. It does not run the server yet." })}</DialogDescription>
      </DialogHeader>
      <div className="grid min-w-0 gap-3">
        <div className="grid gap-1.5"><Label htmlFor="mcp-name">{i18n._({ id: "ui.Name", message: "Name" })}</Label><Input id="mcp-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="flex gap-2" role="group" aria-label={i18n._({ id: "ui.How the Stack reaches it", message: "How the Stack reaches it" })}>
          <Button size="sm" variant={kind === "command" ? "default" : "outline"} aria-pressed={kind === "command"} onClick={() => setKind("command")}>{i18n._({ id: "ui.A command", message: "A command" })}</Button>
          <Button size="sm" variant={kind === "url" ? "default" : "outline"} aria-pressed={kind === "url"} onClick={() => setKind("url")}>{i18n._({ id: "ui.An address", message: "An address" })}</Button>
        </div>
        <div className="grid gap-1.5"><Label htmlFor="mcp-endpoint">{kind === "command" ? i18n._({ id: "ui.Command", message: "Command" }) : i18n._({ id: "ui.Address", message: "Address" })}</Label><Input id="mcp-endpoint" value={value} onChange={(e) => setValue(e.target.value)} placeholder={kind === "command" ? i18n._({ id: "ui.npx some-mcp-server", message: "npx some-mcp-server" }) : "http://192.0.2.10:3000/mcp"} /></div>
        {error && <p role="alert" className="min-w-0 break-words text-sm text-destructive">{error}</p>}
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button>
        <Button disabled={busy || !name.trim() || !value.trim()} onClick={() => { void save(); }}>{busy ? i18n._({ id: "ui.Saving", message: "Saving" }) : i18n._({ id: "ui.Add server", message: "Add server" })}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

function Row({ record, children }: { record: StackConnectionRecord; children: ReactNode }) {
  const state = stateOf(record);
  const detail = record.kind === "home"
    ? [reachWord(record), record.paired_at ? i18n._({ id: "ui.Paired {date}", message: "Paired {date}", values: { date: when(record.paired_at) } }) : "", record.key_fingerprint ?? ""]
    : [reachWord(record), record.endpoint?.type === "url" ? record.endpoint.url : record.endpoint ? [record.endpoint.command, ...(record.endpoint.args ?? [])].join(" ") : ""];
  const used = record.last_used_at ? i18n._({ id: "ui.Last used {date}", message: "Last used {date}", values: { date: when(record.last_used_at) } }) : i18n._({ id: "ui.Not used yet", message: "Not used yet" });
  return <li><Card className="gap-0 py-0"><div className="flex min-w-0 flex-wrap items-center gap-3 p-4">
    <IconChip icon={record.kind === "home" ? "house" : "plug"} tone={state.tone} size="sm" />
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2"><span className="break-words text-sm font-medium">{record.name}</span><Pill tone={state.tone}>{state.word}</Pill></div>
      <span className="min-w-0 break-all text-xs text-muted-foreground">{detail.filter(Boolean).join(" · ")} · {used}</span>
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div></Card></li>;
}

export function StackConnectionsPage({ client, extraSections = [] }: { client: StackClient; extraSections?: readonly StackConnectionsExtraSection[] }) {
  const connections = client.connections;
  const [records, setRecords] = useState<StackConnectionRecord[] | null>(null);
  const [loadError, setLoadError] = useState(""); const [notice, setNotice] = useState<Notice | null>(null);
  const [adding, setAdding] = useState(false); const [removing, setRemoving] = useState<StackConnectionRecord | null>(null);
  const refresh = useCallback(async () => { if (!connections) return; setRecords((await connections.list()).connections); setLoadError(""); }, [connections]);
  useEffect(() => { void refresh().catch((cause) => setLoadError(sentenceOf(cause, i18n._({ id: "ui.The connections could not be read. Reload the page.", message: "The connections could not be read. Reload the page." })))); }, [refresh]);

  const fail = (cause: unknown) => setNotice({ kind: "error", text: sentenceOf(cause, fallback()) });
  async function change(text: string, work: () => Promise<unknown>) { try { await work(); await refresh(); setNotice({ kind: "ok", text }); } catch (cause) { fail(cause); } }
  async function test(c: StackConnectionRecord) { try { const r = await connections!.test(c.id); setNotice({ kind: r.ok ? "ok" : "error", text: r.message }); } catch (cause) { fail(cause); } }

  const header = <div className="flex min-w-0 flex-col gap-1">
    <h2 className="text-lg font-semibold">{i18n._({ id: "ui.Connections", message: "Connections" })}</h2>
    <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Which Homes and tools can use this Stack, and which proxy routes its web traffic can take.", message: "Which Homes and tools can use this Stack, and which proxy routes its web traffic can take." })}</p>
  </div>;
  const list = (items: StackConnectionRecord[], label: string, empty: string, actions: (c: StackConnectionRecord) => ReactNode) => items.length === 0
    ? <p className="rounded-xl bg-muted/40 p-4 text-sm text-muted-foreground">{empty}</p>
    : <ul className="flex min-w-0 flex-col gap-2" aria-label={label}>{items.map((c) => <Row key={c.id} record={c}>{actions(c)}</Row>)}</ul>;
  const pauseButton = (c: StackConnectionRecord) => <Button size="sm" variant="outline" onClick={() => { void change(c.state === "paused" ? i18n._({ id: "ui.Resumed {name}.", message: "Resumed {name}.", values: { name: c.name } }) : i18n._({ id: "ui.Paused {name}.", message: "Paused {name}.", values: { name: c.name } }), () => c.state === "paused" ? connections!.resume(c.id) : connections!.pause(c.id)); }}>{c.state === "paused" ? i18n._({ id: "ui.Resume", message: "Resume" }) : i18n._({ id: "ui.Pause", message: "Pause" })}</Button>;

  const homes = (records ?? []).filter((c) => c.kind === "home"); const servers = (records ?? []).filter((c) => c.kind === "mcp");
  return <div className="flex min-w-0 flex-col gap-8">
    {header}
    {connections && <>
      <NoticeLine notice={notice} onDismiss={() => setNotice(null)} />
      {loadError && !records && <p role="alert" className="text-sm text-destructive">{loadError}</p>}
      {!records && !loadError && <div className="flex flex-col gap-3" aria-busy="true"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>}
      {records && <>
        <section aria-labelledby="homes-heading" className="flex min-w-0 flex-col gap-3">
          <div className="flex min-w-0 flex-col gap-1"><h3 id="homes-heading" className="text-base font-semibold">{i18n._({ id: "ui.Paired Homes", message: "Paired Homes" })}</h3><p className="text-sm text-muted-foreground">{i18n._({ id: "ui.A Home pairs itself when it is installed. Pausing one makes the Stack refuse its requests until you resume it.", message: "A Home pairs itself when it is installed. Pausing one makes the Stack refuse its requests until you resume it." })}</p></div>
          {list(homes, i18n._({ id: "ui.Paired Homes", message: "Paired Homes" }), i18n._({ id: "ui.No Home is paired with this Stack.", message: "No Home is paired with this Stack." }), (c) => pauseButton(c))}
        </section>
        <section aria-labelledby="mcp-heading" className="flex min-w-0 flex-col gap-3">
          <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1"><h3 id="mcp-heading" className="text-base font-semibold">{i18n._({ id: "ui.MCP servers", message: "MCP servers" })}</h3><p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Tools other programs offer. The Stack keeps a record of each one.", message: "Tools other programs offer. The Stack keeps a record of each one." })}</p></div>
            <Button onClick={() => setAdding(true)}><PlusIcon aria-hidden="true" />{i18n._({ id: "ui.Add an MCP server", message: "Add an MCP server" })}</Button>
          </div>
          {list(servers, i18n._({ id: "ui.MCP servers", message: "MCP servers" }), i18n._({ id: "ui.No MCP servers yet.", message: "No MCP servers yet." }), (c) => <>
            <Button size="sm" variant="outline" onClick={() => { void test(c); }}>{i18n._({ id: "ui.Test", message: "Test" })}</Button>
            {pauseButton(c)}
            <Button size="sm" variant="destructive" onClick={() => setRemoving(c)}>{i18n._({ id: "ui.Remove", message: "Remove" })}</Button>
          </>)}
        </section>
      </>}
    </>}
    <StackNetworkRoutes client={client} />
    {extraSections.map((s) => <section key={s.id} aria-label={s.title} className="flex min-w-0 flex-col gap-3">{s.content}</section>)}
    {connections && <AddMcpDialog open={adding} connections={connections} onClose={() => setAdding(false)} onAdded={() => { setAdding(false); void refresh().then(() => setNotice({ kind: "ok", text: i18n._({ id: "ui.MCP server added.", message: "MCP server added." }) })).catch(fail); }} />}
    <Dialog open={removing !== null} onOpenChange={(next) => { if (!next) setRemoving(null); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{i18n._({ id: "ui.Remove {name}?", message: "Remove {name}?", values: { name: removing?.name ?? "" } })}</DialogTitle><DialogDescription>{i18n._({ id: "ui.Only the Stack's record is removed. The server itself is not touched.", message: "Only the Stack's record is removed. The server itself is not touched." })}</DialogDescription></DialogHeader>
        <DialogFooter><Button variant="ghost" onClick={() => setRemoving(null)}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button><Button variant="destructive" onClick={() => { const c = removing; setRemoving(null); if (c) void change(i18n._({ id: "ui.Removed {name}.", message: "Removed {name}.", values: { name: c.name } }), () => connections!.remove(c.id)); }}>{i18n._({ id: "ui.Remove", message: "Remove" })}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}
