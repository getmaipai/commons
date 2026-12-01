// A laptop with an 8 GB card inside and an 8 GB card in a Thunderbolt box, as the fit solver would plan the switched-on features
// (numbers measured on the MSI laptop, 2026-11-30). `fakeFit` answers for any set of features, so the page's switches move the bars.
import type { StackFitView } from "./StackClient";

const GIB = 1_073_741_824;
const g = (n: number): number => Math.round(n * GIB);
type Seg = StackFitView["full"]["devices"][number]["segments"][number];
const internal = { id: "gpu-internal", name: "RTX 2070 Super", kind: "internal" as const, usable_bytes: g(6.6) };
const external = { id: "gpu-egpu", name: "RTX 3070", kind: "external" as const, usable_bytes: g(6.65) };
const memory = { id: "cpu", name: "System memory", kind: "cpu" as const, usable_bytes: g(25) };

const MODELS: Record<string, { label: string; role: string; bytes: number; file: number; where: "internal" | "memory" | "external"; state: Seg["state"] }> = {
  chat: { label: "Qwen3 8B", role: "chat", bytes: g(6.4), file: g(5), where: "internal", state: "resident" },
  stt: { label: "Moonshine Tiny", role: "stt", bytes: g(0.2), file: g(0.1), where: "memory", state: "resident" },
  voice: { label: "Chatterbox Nano", role: "tts", bytes: g(2.6), file: g(2), where: "memory", state: "resident" },
  embeddings: { label: "Memory and search model", role: "embed", bytes: g(0.1), file: g(0.08), where: "memory", state: "resident" },
  pictures: { label: "Flux Klein", role: "image", bytes: g(6), file: g(4.5), where: "external", state: "onDemand" },
};

function plan(features: string[], withExternal: boolean, runOn: Record<string, string> = {}): StackFitView["full"] {
  const placements: StackFitView["full"]["placements"] = [];
  const unavailable: StackFitView["full"]["unavailable"] = [];
  const devs = [internal, ...(withExternal ? [external] : []), memory].map((d) => ({ ...d, reserve_bytes: 0, free_bytes: d.usable_bytes, segments: [] as Seg[] }));
  const byId = (where: string) => devs.find((d) => d.kind === (where === "memory" ? "cpu" : where))!;
  for (const feature of features) {
    const m = MODELS[feature];
    if (!m) continue;
    const pin = runOn[feature];
    const where = pin === "internal" ? "internal" : pin === "external" ? "external" : pin === "cpu" ? "memory" : m.where;
    const device = byId(where);
    if (!device) { unavailable.push({ feature, reason: `${feature} needs the external device` }); continue; }
    device.segments.push({ feature, label: m.label, bytes: m.bytes, weights_bytes: m.file, measured: feature === "chat", state: m.state });
    if (m.state === "onDemand") device.reserve_bytes = Math.max(device.reserve_bytes, m.bytes);
    placements.push({ feature, role: m.role, model: m.label.toLowerCase().replace(/ /g, "-"), label: m.label, device_id: device.id, bytes: m.bytes, state: m.state, run_on: pin ?? "auto" });
  }
  for (const d of devs) d.free_bytes = d.usable_bytes - d.segments.filter((s) => s.state === "resident").reduce((n, s) => n + s.bytes, 0) - d.reserve_bytes;
  const sum = (f: (d: (typeof devs)[number]) => number) => devs.reduce((n, d) => n + f(d), 0);
  return { ok: true, placements, unavailable, shortfalls: [], devices: devs, totals: { usable_bytes: sum((d) => d.usable_bytes), used_bytes: sum((d) => d.segments.filter((s) => s.state === "resident").reduce((n, s) => n + s.bytes, 0)), reserved_bytes: sum((d) => d.reserve_bytes), free_bytes: sum((d) => d.free_bytes) } };
}

const FEATURE_ROLE: Record<string, string> = { chat: "chat", stt: "stt", voice: "tts", embeddings: "embed", pictures: "image" };
const CRITICAL = new Set(["chat", "stt", "voice", "embeddings"]);
const CPU_OK = new Set(["stt", "voice", "embeddings"]);
const LABEL: Record<string, string> = { chat: "Chat", stt: "Listening", voice: "Voice", embeddings: "Memory search", pictures: "Pictures" };

/** `runOn` is the person's choice per feature (auto when absent); `oneCard` drops the external card from what is offered. */
export function fakeFit(features: string[] = ["chat", "stt", "voice", "embeddings", "pictures"], runOn: Record<string, string> = {}, oneCard = false): StackFitView {
  const pictures = features.includes("pictures");
  const guaranteed = plan(features.filter((f) => f !== "pictures"), false);
  if (pictures) guaranteed.unavailable.push({ feature: "pictures", reason: "pictures needs the external device" });
  const result: StackFitView = {
    features,
    reasons: pictures ? ["Pictures: Flux Klein runs on RTX 3070 and stops when it is unplugged."] : [],
    devices_seen: [{ id: internal.id, name: internal.name, kind: "internal", volatile: false }, { id: external.id, name: external.name, kind: "external", volatile: true }],
    full: plan(features, true, runOn),
    guaranteed,
    run_on: Object.keys(FEATURE_ROLE).map((feature) => ({
      feature, role: FEATURE_ROLE[feature]!, label: LABEL[feature]!, value: runOn[feature] ?? "auto",
      options: [{ value: "auto", label: "Automatic" }, { value: "internal", label: "Internal GPU (RTX 2070 Super)" }, ...(oneCard ? [] : [{ value: "external", label: "External GPU (RTX 3070)" }]), ...(CPU_OK.has(feature) ? [{ value: "cpu", label: "Processor" }] : [])],
      unmet: null, acknowledged: false, critical: CRITICAL.has(feature),
    })).filter((row) => features.includes(row.feature) || row.value !== "auto"),
  };
  return result;
}
export const FAKE_FIT = fakeFit();
