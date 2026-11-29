// CONN-UI-01. Network routes: the proxy routes the Stack sends its web traffic through, the rules that pick one, and a dry run. It takes a `StackClient`
// (its optional `egress`), never `fetch`, and is mounted by the Stack admin page and by Home through `screens.json`. List rows and the edit dialog copy
// `StackLorasPage` and its dialogs. A route's login is write-only: the page shows "Login saved" and never the secret. Kit primitives and tokens only.
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/kit/ui/dialog";
import { Input } from "@/kit/ui/input";
import { Label } from "@/kit/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/kit/ui/select";
import { Skeleton } from "@/kit/ui/skeleton";
import { Switch } from "@/kit/ui/switch";
import { i18n } from "@/kit/i18n";
import { getIcon } from "@/kit/icons";
import { sentenceOf } from "./StackClient";
import type { StackClient, StackEgressCheck, StackEgressClient, StackEgressPurpose, StackEgressRoute, StackEgressRule } from "./StackClient";
import { IconChip, NoticeLine, Pill } from "./StackParts";
import type { Notice } from "./StackParts";
import type { Tone } from "./stackLogic";

const PlusIcon = getIcon("plus");
const fallback = () => i18n._({ id: "ui.That could not be saved. Try again.", message: "That could not be saved. Try again." });

/** The plain word and tone for a route: a paused route says so first; an unknown state is "not checked yet". */
export function routeStateOf(route: Pick<StackEgressRoute, "state" | "paused">): { word: string; tone: Tone } {
  if (route.paused) return { word: i18n._({ id: "ui.Paused", message: "Paused" }), tone: "muted" };
  if (route.state === "ready") return { word: i18n._({ id: "ui.Ready", message: "Ready" }), tone: "ok" };
  if (route.state === "down") return { word: i18n._({ id: "ui.Down", message: "Down" }), tone: "bad" };
  if (route.state === "login_refused" || route.state === "needs_login" || route.state === "needs login") return { word: i18n._({ id: "ui.Needs login", message: "Needs login" }), tone: "bad" };
  return { word: i18n._({ id: "ui.Not checked yet", message: "Not checked yet" }), tone: "warn" };
}

function RouteDialog({ route, open, egress, onClose, onSaved }: { route: StackEgressRoute | null; open: boolean; egress: StackEgressClient; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(""); const [url, setUrl] = useState(""); const [exitHint, setExitHint] = useState(""); const [statusUrl, setStatusUrl] = useState("");
  const [username, setUsername] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setName(route?.name ?? ""); setUrl(route?.url ?? ""); setExitHint(route?.exit_hint ?? ""); setStatusUrl(route?.status_url ?? ""); setUsername(""); setPassword(""); setError("");
  }, [open, route]);
  async function save() {
    if (!/^https?:\/\//i.test(url.trim())) { setError(i18n._({ id: "ui.Enter a proxy address that starts with http:// or https://. SOCKS proxies are not supported yet; use the proxy's HTTP port (8888 on gluetun).", message: "Enter a proxy address that starts with http:// or https://. SOCKS proxies are not supported yet; use the proxy's HTTP port (8888 on gluetun)." })); return; }
    setBusy(true); setError("");
    const body = { name: name.trim(), url: url.trim(), exit_hint: exitHint.trim(), status_url: statusUrl.trim() || null, ...(username || password ? { login: { username, password } } : {}) };
    try { if (route) await egress.updateRoute(route.id, body); else await egress.createRoute(body); onSaved(); }
    catch (cause) { setError(sentenceOf(cause, i18n._({ id: "ui.The route could not be saved. Check the fields and try again.", message: "The route could not be saved. Check the fields and try again." }))); }
    finally { setBusy(false); }
  }
  return <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{route ? i18n._({ id: "ui.Edit route", message: "Edit route" }) : i18n._({ id: "ui.Add a route", message: "Add a route" })}</DialogTitle>
        <DialogDescription>{i18n._({ id: "ui.Only HTTP proxies work today. Use the proxy's HTTP port (8888 on gluetun).", message: "Only HTTP proxies work today. Use the proxy's HTTP port (8888 on gluetun)." })}</DialogDescription>
      </DialogHeader>
      <div className="grid min-w-0 gap-3">
        <div className="grid gap-1.5"><Label htmlFor="route-name">{i18n._({ id: "ui.Name", message: "Name" })}</Label><Input id="route-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="vpn-1" /></div>
        <div className="grid gap-1.5"><Label htmlFor="route-url">{i18n._({ id: "ui.Proxy address", message: "Proxy address" })}</Label><Input id="route-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="http://192.0.2.10:8888" /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5"><Label htmlFor="route-user">{i18n._({ id: "ui.User name (optional)", message: "User name (optional)" })}</Label><Input id="route-user" autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="route-password">{i18n._({ id: "ui.Password (optional)", message: "Password (optional)" })}</Label><Input id="route-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        </div>
        {route?.has_login && !password && <p className="text-xs text-muted-foreground">{i18n._({ id: "ui.A login is already saved. Leave these fields empty to keep it.", message: "A login is already saved. Leave these fields empty to keep it." })}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5"><Label htmlFor="route-exit">{i18n._({ id: "ui.Exit hint", message: "Exit hint" })}</Label><Input id="route-exit" value={exitHint} onChange={(e) => setExitHint(e.target.value)} placeholder="US" /></div>
          <div className="grid gap-1.5"><Label htmlFor="route-status">{i18n._({ id: "ui.Status address (optional)", message: "Status address (optional)" })}</Label><Input id="route-status" value={statusUrl} onChange={(e) => setStatusUrl(e.target.value)} placeholder="http://gluetun:8000" /></div>
        </div>
        {error && <p role="alert" className="min-w-0 break-words text-sm text-destructive">{error}</p>}
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button>
        <Button disabled={busy || !name.trim() || !url.trim()} onClick={() => { void save(); }}>{busy ? i18n._({ id: "ui.Saving", message: "Saving" }) : i18n._({ id: "ui.Save route", message: "Save route" })}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

function DeleteDialog({ route, onClose, onConfirm }: { route: StackEgressRoute | null; onClose: () => void; onConfirm: (route: StackEgressRoute) => void }) {
  return <Dialog open={route !== null} onOpenChange={(next) => { if (!next) onClose(); }}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{i18n._({ id: "ui.Delete {route}?", message: "Delete {route}?", values: { route: route?.name ?? "" } })}</DialogTitle>
        <DialogDescription>{i18n._({ id: "ui.The route and its saved login are removed. A rule that uses it must be moved first.", message: "The route and its saved login are removed. A rule that uses it must be moved first." })}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button>
        <Button variant="destructive" onClick={() => { if (route) onConfirm(route); }}>{i18n._({ id: "ui.Delete route", message: "Delete route" })}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

function RouteChoices({ routes }: { routes: StackEgressRoute[] }) {
  return <><SelectItem value="direct">{i18n._({ id: "ui.Direct", message: "Direct" })}</SelectItem>{routes.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</>;
}

function RuleRow({ label, route, strict, routes, onRoute, onStrict, onRemove }: { label: string; route: string; strict: boolean; routes: StackEgressRoute[]; onRoute: (route: string) => void; onStrict: (strict: boolean) => void; onRemove?: () => void }) {
  return <div className="flex min-w-0 flex-wrap items-center gap-3 py-3">
    <span className="min-w-40 flex-1 break-words text-sm font-medium">{label}</span>
    <Select value={route} onValueChange={onRoute}><SelectTrigger className="w-48" aria-label={i18n._({ id: "ui.Route for {rule}", message: "Route for {rule}", values: { rule: label } })}><SelectValue /></SelectTrigger><SelectContent><RouteChoices routes={routes} /></SelectContent></Select>
    <Label className="flex items-center gap-2 text-sm"><Switch checked={strict} onCheckedChange={onStrict} aria-label={i18n._({ id: "ui.Strict for {rule}", message: "Strict for {rule}", values: { rule: label } })} />{i18n._({ id: "ui.Strict", message: "Strict" })}</Label>
    {onRemove && <Button size="sm" variant="ghost" aria-label={i18n._({ id: "ui.Remove {rule}", message: "Remove {rule}", values: { rule: label } })} onClick={onRemove}>{i18n._({ id: "ui.Remove", message: "Remove" })}</Button>}
  </div>;
}

export function StackNetworkRoutes({ client }: { client: StackClient }) {
  const egress = client.egress;
  const [routes, setRoutes] = useState<StackEgressRoute[] | null>(null);
  const [rules, setRules] = useState<StackEgressRule[]>([]);
  const [purposes, setPurposes] = useState<StackEgressPurpose[]>([]);
  const [loadError, setLoadError] = useState(""); const [notice, setNotice] = useState<Notice | null>(null);
  const [editing, setEditing] = useState<StackEgressRoute | "new" | null>(null); const [deleting, setDeleting] = useState<StackEgressRoute | null>(null);
  const [tests, setTests] = useState<Record<string, StackEgressCheck[]>>({});
  const [purpose, setPurpose] = useState(""); const [callRoute, setCallRoute] = useState("none"); const [host, setHost] = useState(""); const [resolved, setResolved] = useState(""); const [resolving, setResolving] = useState(false);
  const [hostPattern, setHostPattern] = useState(""); const [hostRoute, setHostRoute] = useState("direct");

  const load = useCallback(async () => {
    if (!egress) return;
    const [r, ru, p] = await Promise.all([egress.routes(), egress.rules(), egress.purposes()]);
    setRoutes(r.routes); setRules(ru.rules); setPurposes(p.purposes); setPurpose((old) => old || p.purposes[0]?.id || ""); setLoadError("");
  }, [egress]);
  useEffect(() => { void load().catch((cause) => setLoadError(sentenceOf(cause, i18n._({ id: "ui.Network routes could not be read. Reload the page.", message: "Network routes could not be read. Reload the page." })))); }, [load]);

  if (!egress) return <section className="flex min-w-0 flex-col gap-2"><h2 className="text-lg font-semibold">{i18n._({ id: "ui.Network routes", message: "Network routes" })}</h2><p className="text-sm text-muted-foreground">{i18n._({ id: "ui.This Stack does not manage network routes yet.", message: "This Stack does not manage network routes yet." })}</p></section>;
  if (loadError && !routes) return <p role="alert" className="text-sm text-destructive">{loadError}</p>;
  if (!routes) return <div className="flex flex-col gap-3" aria-busy="true"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>;

  const fail = (cause: unknown) => setNotice({ kind: "error", text: sentenceOf(cause, fallback()) });
  async function change(text: string, work: () => Promise<unknown>) { try { await work(); await load(); setNotice({ kind: "ok", text }); } catch (cause) { fail(cause); } }
  const saveRule = (rule: StackEgressRule) => change(i18n._({ id: "ui.Rule saved.", message: "Rule saved." }), () => egress.putRule(rule));
  async function test(route: StackEgressRoute) { try { const result = await egress!.testRoute(route.id); setTests((v) => ({ ...v, [route.id]: result.checks })); await load(); } catch (cause) { fail(cause); } }
  async function dryRun() {
    setResolving(true); setResolved("");
    try {
      const r = await egress!.resolve({ purpose, ...(callRoute !== "none" ? { egress: callRoute } : {}), ...(host.trim() ? { host: host.trim() } : {}) });
      const stateWord = routeStateOf({ state: r.state, paused: false }).word;
      setResolved(i18n._({ id: "ui.{route}, chosen by the {rule} rule. State: {state}.", message: "{route}, chosen by the {rule} rule. State: {state}.", values: { route: r.route, rule: r.rule, state: stateWord } }));
    } catch (cause) { setResolved(sentenceOf(cause, i18n._({ id: "ui.The dry run could not be completed. Check the purpose and try again.", message: "The dry run could not be completed. Check the purpose and try again." }))); }
    finally { setResolving(false); }
  }
  const defaultRule = rules.find((r) => r.match.kind === "default") ?? { match: { kind: "default" } as const, route: "direct", strict: false };
  const purposeRule = (id: string) => rules.find((r) => r.match.kind === "purpose" && r.match.purpose === id);
  const hostRules = rules.filter((r): r is StackEgressRule & { match: { kind: "host"; pattern: string } } => r.match.kind === "host");

  return <section aria-labelledby="routes-heading" className="flex min-w-0 flex-col gap-6">
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id="routes-heading" className="text-lg font-semibold">{i18n._({ id: "ui.Network routes", message: "Network routes" })}</h2>
        <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.A route is an HTTP proxy someone else runs. The Stack does not start the proxy or its tunnel.", message: "A route is an HTTP proxy someone else runs. The Stack does not start the proxy or its tunnel." })}</p>
      </div>
      <Button onClick={() => setEditing("new")}><PlusIcon aria-hidden="true" />{i18n._({ id: "ui.Add a route", message: "Add a route" })}</Button>
    </div>
    <NoticeLine notice={notice} onDismiss={() => setNotice(null)} />

    {routes.length === 0
      ? <p className="rounded-xl bg-muted/40 p-4 text-sm text-muted-foreground">{i18n._({ id: "ui.No routes yet. Add the address of an HTTP proxy you run. Routes start unused; the default rule sends traffic directly.", message: "No routes yet. Add the address of an HTTP proxy you run. Routes start unused; the default rule sends traffic directly." })}</p>
      : <ul className="flex min-w-0 flex-col gap-2" aria-label={i18n._({ id: "ui.Network routes", message: "Network routes" })}>
        {routes.map((route) => {
          const state = routeStateOf(route);
          return <li key={route.id}><Card className="gap-0 py-0"><div className="flex min-w-0 flex-col gap-3 p-4">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <IconChip icon="network" tone={state.tone} size="sm" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex min-w-0 flex-wrap items-center gap-2"><span className="break-words text-sm font-medium">{route.name}</span><Pill tone={state.tone}>{state.word}</Pill>{route.has_login && <Pill>{i18n._({ id: "ui.Login saved", message: "Login saved" })}</Pill>}</div>
                <span className="min-w-0 break-all text-xs text-muted-foreground">{route.exit_hint || i18n._({ id: "ui.No exit hint", message: "No exit hint" })} · {route.url}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => { void test(route); }}>{i18n._({ id: "ui.Test", message: "Test" })}</Button>
                <Button size="sm" variant="outline" onClick={() => { void change(route.paused ? i18n._({ id: "ui.Route resumed.", message: "Route resumed." }) : i18n._({ id: "ui.Route paused.", message: "Route paused." }), () => route.paused ? egress.resumeRoute(route.id) : egress.pauseRoute(route.id)); }}>{route.paused ? i18n._({ id: "ui.Resume", message: "Resume" }) : i18n._({ id: "ui.Pause", message: "Pause" })}</Button>
                <Button size="sm" variant="outline" onClick={() => setEditing(route)}>{i18n._({ id: "ui.Edit", message: "Edit" })}</Button>
                <Button size="sm" variant="destructive" onClick={() => setDeleting(route)}>{i18n._({ id: "ui.Delete", message: "Delete" })}</Button>
              </div>
            </div>
            {tests[route.id] && <ul className="grid gap-1 sm:grid-cols-2" aria-label={i18n._({ id: "ui.Test result for {route}", message: "Test result for {route}", values: { route: route.name } })}>{tests[route.id]!.map((c) => <li key={c.id} className="min-w-0 break-words text-sm"><span className={c.ok ? "text-[var(--status-ok)]" : "text-destructive"}>{c.ok ? i18n._({ id: "ui.OK", message: "OK" }) : i18n._({ id: "ui.Needs attention", message: "Needs attention" })}</span> · {c.label}: {c.warning ?? c.message}</li>)}</ul>}
          </div></Card></li>;
        })}
      </ul>}

    <div className="flex min-w-0 flex-col gap-2">
      <h3 className="text-base font-semibold">{i18n._({ id: "ui.Where traffic goes", message: "Where traffic goes" })}</h3>
      <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.No matching rule means the default route, which is direct unless you change it.", message: "No matching rule means the default route, which is direct unless you change it." })}</p>
      <Card className="gap-0 py-0"><div className="flex min-w-0 flex-col divide-y px-4">
        <RuleRow label={i18n._({ id: "ui.Default", message: "Default" })} route={defaultRule.route} strict={defaultRule.strict} routes={routes} onRoute={(v) => { void saveRule({ match: { kind: "default" }, route: v, strict: defaultRule.strict }); }} onStrict={(v) => { void saveRule({ match: { kind: "default" }, route: defaultRule.route, strict: v }); }} />
        {purposes.filter((p) => p.routable).map((p) => { const rule = purposeRule(p.id); return <RuleRow key={p.id} label={p.label} route={rule?.route ?? "direct"} strict={rule?.strict ?? false} routes={routes} onRoute={(v) => { void saveRule({ match: { kind: "purpose", purpose: p.id }, route: v, strict: rule?.strict ?? false }); }} onStrict={(v) => { void saveRule({ match: { kind: "purpose", purpose: p.id }, route: rule?.route ?? "direct", strict: v }); }} />; })}
        {hostRules.map((r) => <RuleRow key={r.match.pattern} label={r.match.pattern} route={r.route} strict={r.strict} routes={routes} onRoute={(v) => { void saveRule({ match: r.match, route: v, strict: r.strict }); }} onStrict={(v) => { void saveRule({ match: r.match, route: r.route, strict: v }); }} onRemove={() => { void change(i18n._({ id: "ui.Host rule removed.", message: "Host rule removed." }), () => egress.deleteRule(`host:${r.match.pattern}`)); }} />)}
        <div className="flex min-w-0 flex-wrap items-end gap-3 py-3">
          <div className="grid min-w-40 flex-1 gap-1.5"><Label htmlFor="host-pattern">{i18n._({ id: "ui.Add host rule", message: "Add host rule" })}</Label><Input id="host-pattern" value={hostPattern} onChange={(e) => setHostPattern(e.target.value)} placeholder={i18n._({ id: "ui.example.com or *.example.com", message: "example.com or *.example.com" })} /></div>
          <Select value={hostRoute} onValueChange={setHostRoute}><SelectTrigger className="w-48" aria-label={i18n._({ id: "ui.Route for the new host rule", message: "Route for the new host rule" })}><SelectValue /></SelectTrigger><SelectContent><RouteChoices routes={routes} /></SelectContent></Select>
          <Button disabled={!hostPattern.trim()} onClick={() => { void saveRule({ match: { kind: "host", pattern: hostPattern.trim() }, route: hostRoute, strict: false }); setHostPattern(""); }}>{i18n._({ id: "ui.Add host", message: "Add host" })}</Button>
        </div>
      </div></Card>
    </div>

    <div className="flex min-w-0 flex-col gap-2">
      <h3 className="text-base font-semibold">{i18n._({ id: "ui.What would happen", message: "What would happen" })}</h3>
      <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Check which route a call would use without sending a request.", message: "Check which route a call would use without sending a request." })}</p>
      <Card className="gap-0 py-0"><div className="grid min-w-0 gap-3 p-4 sm:grid-cols-3">
        <div className="grid gap-1.5"><Label>{i18n._({ id: "ui.Purpose", message: "Purpose" })}</Label><Select value={purpose} onValueChange={setPurpose}><SelectTrigger aria-label={i18n._({ id: "ui.Purpose", message: "Purpose" })}><SelectValue /></SelectTrigger><SelectContent>{purposes.map((p) => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}</SelectContent></Select></div>
        <div className="grid gap-1.5"><Label>{i18n._({ id: "ui.Call route (optional)", message: "Call route (optional)" })}</Label><Select value={callRoute} onValueChange={setCallRoute}><SelectTrigger aria-label={i18n._({ id: "ui.Call route (optional)", message: "Call route (optional)" })}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">{i18n._({ id: "ui.Use rules", message: "Use rules" })}</SelectItem><RouteChoices routes={routes} /></SelectContent></Select></div>
        <div className="grid gap-1.5"><Label htmlFor="dry-host">{i18n._({ id: "ui.Host (optional)", message: "Host (optional)" })}</Label><Input id="dry-host" value={host} onChange={(e) => setHost(e.target.value)} placeholder="example.com" /></div>
        <Button className="sm:col-span-3 sm:justify-self-end" disabled={resolving || !purpose} onClick={() => { void dryRun(); }}>{resolving ? i18n._({ id: "ui.Checking", message: "Checking" }) : i18n._({ id: "ui.What would happen", message: "What would happen" })}</Button>
        {resolved && <p role="status" className="min-w-0 break-words rounded-xl bg-muted/40 p-3 text-sm sm:col-span-3">{resolved}</p>}
      </div></Card>
    </div>

    <RouteDialog route={editing === "new" ? null : editing} open={editing !== null} egress={egress} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void load().then(() => setNotice({ kind: "ok", text: i18n._({ id: "ui.Route saved.", message: "Route saved." }) })).catch(fail); }} />
    <DeleteDialog route={deleting} onClose={() => setDeleting(null)} onConfirm={(route) => { setDeleting(null); void change(i18n._({ id: "ui.Route deleted.", message: "Route deleted." }), () => egress.deleteRoute(route.id)); }} />
  </section>;
}
