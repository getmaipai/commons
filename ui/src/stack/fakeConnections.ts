// CONN-UI-01/02. The in-memory routes, rules, Homes and MCP servers behind `createFakeStackClient`. It keeps the Stack's own refusals that the page
// depends on (a rule that names a route blocks its deletion; a duplicate name; a missing proxy scheme) and says its sentences like the Stack does.
import { StackClientError } from "./StackClient";
import type { StackConnectionRecord, StackConnectionsClient, StackEgressClient, StackEgressPurpose, StackEgressRoute, StackEgressRule } from "./StackClient";

type Gate = (method: string, args: unknown[]) => Promise<void>;
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const refuse = (message: string, code: string) => new StackClientError(message, code);

export interface FakeEgress extends StackEgressClient { snapshot(): { routes: StackEgressRoute[]; rules: StackEgressRule[] } }
export interface FakeConnections extends StackConnectionsClient { snapshot(): StackConnectionRecord[] }

export function createFakeEgress(gate: Gate): FakeEgress {
  let seq = 2;
  const routes: StackEgressRoute[] = [
    { id: "route_aaaa1111", name: "vpn-1", kind: "http", url: "http://192.0.2.10:8888", has_login: false, exit_hint: "US", paused: false, status_url: null, has_status_key: false, state: "ready", state_since: null },
  ];
  const rules: StackEgressRule[] = [{ match: { kind: "default" }, route: "direct", strict: false }];
  const purposes: StackEgressPurpose[] = [{ id: "media.fetch", label: "Podcasts and video", routable: true }, { id: "model.download", label: "Model downloads", routable: true }, { id: "stack.internal", label: "The Stack itself", routable: false }];
  const find = (id: string) => { const r = routes.find((x) => x.id === id || x.name === id); if (!r) throw refuse("No route is named that, so nothing was changed. Reload the page.", "unknown_route"); return r; };
  const keyOf = (m: StackEgressRule["match"]) => m.kind === "default" ? "default" : m.kind === "purpose" ? `purpose:${m.purpose}` : `host:${m.pattern}`;
  const proxyProblem = (url: string) => /^https?:\/\//i.test(url) ? null : "A route is an http:// or https:// proxy address. SOCKS is not supported yet.";
  return {
    async routes() { await gate("egress.routes", []); return { routes: clone(routes) }; },
    async rules() { await gate("egress.rules", []); return { rules: clone(rules) }; },
    async purposes() { await gate("egress.purposes", []); return { purposes: clone(purposes) }; },
    async createRoute(body) {
      await gate("egress.createRoute", [body]);
      const bad = proxyProblem(body.url); if (bad) throw refuse(bad, "invalid_route");
      if (routes.some((r) => r.name === body.name)) throw refuse(`A route named ${body.name} already exists. Pick another name.`, "invalid_route");
      const route: StackEgressRoute = { id: `route_bbbb${String(seq++).padStart(4, "0")}`, name: body.name, kind: "http", url: body.url, has_login: Boolean(body.login), exit_hint: body.exit_hint ?? "", paused: false, status_url: body.status_url ?? null, has_status_key: false, state: "unknown", state_since: null };
      routes.push(route); return clone(route);
    },
    async updateRoute(id, body) {
      await gate("egress.updateRoute", [id, body]);
      const route = find(id);
      if (body.url !== undefined) { const bad = proxyProblem(body.url); if (bad) throw refuse(bad, "invalid_route"); route.url = body.url; }
      if (body.name !== undefined) route.name = body.name;
      if (body.exit_hint !== undefined) route.exit_hint = body.exit_hint;
      if (body.status_url !== undefined) route.status_url = body.status_url;
      if (body.login) route.has_login = true;
      return clone(route);
    },
    async deleteRoute(id) {
      await gate("egress.deleteRoute", [id]);
      const route = find(id);
      const using = rules.filter((r) => r.route === route.id || r.route === route.name).length;
      if (using > 0) throw refuse(`${route.name} is used by ${using} rule${using === 1 ? "" : "s"}. Move those rules to another route or to direct, then delete it.`, "route_in_use");
      routes.splice(routes.indexOf(route), 1); return { ok: true as const };
    },
    async pauseRoute(id) { await gate("egress.pauseRoute", [id]); const r = find(id); r.paused = true; return clone(r); },
    async resumeRoute(id) { await gate("egress.resumeRoute", [id]); const r = find(id); r.paused = false; return clone(r); },
    async testRoute(id) {
      await gate("egress.testRoute", [id]); const r = find(id);
      const up = !r.url.includes("closed");
      r.state = up ? "ready" : "down";
      return { route: r.name, checks: [{ id: "reach", label: "Proxy answers", ok: up, message: up ? "The proxy answered." : "The proxy does not answer. Check that it is running." }, { id: "exit", label: "Exit address", ok: true, message: "203.0.113.7" }] };
    },
    async putRule(body) {
      await gate("egress.putRule", [body]);
      if (body.route !== "direct") find(body.route);
      const key = keyOf(body.match); const at = rules.findIndex((r) => keyOf(r.match) === key);
      const stored = body.route === "direct" ? "direct" : find(body.route).id;
      const rule = { ...clone(body), route: stored };
      if (at >= 0) rules[at] = rule; else rules.push(rule);
      return { rule: clone(rule) };
    },
    async deleteRule(match) { await gate("egress.deleteRule", [match]); const at = rules.findIndex((r) => keyOf(r.match) === match); if (at >= 0) rules.splice(at, 1); return { rules: clone(rules) }; },
    async resolve(query) {
      await gate("egress.resolve", [query]);
      const call = query.egress ? query.egress : null;
      if (call) { const r = call === "direct" ? null : find(call); return { route: r?.name ?? "direct", rule: "call", state: r ? (r.paused ? "paused" : r.state) : "ready" }; }
      const pick = (rule: StackEgressRule, kind: "host" | "purpose" | "default") => { const r = rule.route === "direct" ? null : find(rule.route); return { route: r?.name ?? "direct", rule: kind, state: r ? (r.paused ? "paused" : r.state) : "ready" }; };
      const hostRule = query.host ? rules.find((r) => r.match.kind === "host" && r.match.pattern === query.host) : undefined; if (hostRule) return pick(hostRule, "host");
      const purposeRule = rules.find((r) => r.match.kind === "purpose" && r.match.purpose === query.purpose); if (purposeRule) return pick(purposeRule, "purpose");
      return pick(rules.find((r) => r.match.kind === "default") ?? { match: { kind: "default" }, route: "direct", strict: false }, "default");
    },
    snapshot: () => ({ routes: clone(routes), rules: clone(rules) }),
  };
}

export function createFakeConnections(gate: Gate): FakeConnections {
  let seq = 1;
  const records: StackConnectionRecord[] = [
    { id: "conn_home0001", kind: "home", name: "Home on this computer", reach: "this_computer", state: "connected", paired_at: "2026-11-20T10:00:00Z", last_used_at: "2026-11-29T09:30:00Z", key_fingerprint: null },
    { id: "conn_home0002", kind: "home", name: "Upstairs Home", reach: "home_network", state: "not_seen_lately", paired_at: "2026-11-21T10:00:00Z", last_used_at: null, key_fingerprint: "SHA256:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" },
  ];
  const find = (id: string) => { const r = records.find((x) => x.id === id); if (!r) throw refuse("No connection has this id. Reload the page.", "not_found"); return r; };
  return {
    async list() { await gate("connections.list", []); return { connections: clone(records) }; },
    async addMcp(body) {
      await gate("connections.addMcp", [body]);
      if (records.some((r) => r.name === body.name)) throw refuse(`A connection named ${body.name} already exists. Pick another name.`, "invalid_connection");
      if (body.endpoint.type === "url" && !/^https?:\/\//.test(body.endpoint.url)) throw refuse("An MCP address starts with http:// or https://.", "invalid_connection");
      const rec: StackConnectionRecord = { id: `conn_mcp${String(seq++).padStart(5, "0")}`, kind: "mcp", name: body.name, reach: body.endpoint.type, state: "not_tested", endpoint: body.endpoint, tools: [], last_used_at: null };
      records.push(rec); return clone(rec);
    },
    async pause(id) { await gate("connections.pause", [id]); const r = find(id); r.state = "paused"; return clone(r); },
    async resume(id) { await gate("connections.resume", [id]); const r = find(id); r.state = r.kind === "mcp" ? "not_tested" : "connected"; return clone(r); },
    async remove(id) { await gate("connections.remove", [id]); records.splice(records.indexOf(find(id)), 1); return { ok: true as const }; },
    async test(id) { await gate("connections.test", [id]); find(id); return { ok: false, available: false, message: "Testing a connection is not available yet." }; },
    snapshot: () => clone(records),
  };
}
