// A laptop with an 8 GB card inside and an 8 GB card in a Thunderbolt box, as the fit solver would plan chat and pictures (numbers measured on the MSI laptop, 2026-11-30).
import type { StackFitView } from "./StackClient";

const GIB = 1_073_741_824;
const g = (n: number): number => Math.round(n * GIB);
const internal = { id: "gpu-internal", name: "RTX 2070 Super", kind: "internal" as const, usable_bytes: g(6.6) };
const external = { id: "gpu-egpu", name: "RTX 3070", kind: "external" as const, usable_bytes: g(6.65) };
const chat = { feature: "chat", label: "Qwen3 8B", bytes: g(6.4), state: "resident" as const };
const pictures = { feature: "pictures", label: "Flux Klein", bytes: g(6), state: "onDemand" as const };
const place = (feature: string, role: string, label: string, device_id: string, bytes: number, state: "resident" | "onDemand") => ({ feature, role, model: label.toLowerCase().replace(/ /g, "-"), label, device_id, bytes, state });

export const FAKE_FIT: StackFitView = {
  features: ["chat", "pictures"],
  reasons: ["pictures: Flux Klein runs on RTX 3070 and is unavailable when it is unplugged."],
  devices_seen: [
    { id: internal.id, name: internal.name, kind: "internal", volatile: false },
    { id: external.id, name: external.name, kind: "external", volatile: true },
  ],
  full: {
    ok: true, unavailable: [], shortfalls: [],
    placements: [place("chat", "chat", chat.label, internal.id, chat.bytes, "resident"), place("pictures", "image", pictures.label, external.id, pictures.bytes, "onDemand")],
    devices: [
      { ...internal, reserve_bytes: 0, free_bytes: internal.usable_bytes - chat.bytes, segments: [chat] },
      { ...external, reserve_bytes: pictures.bytes, free_bytes: external.usable_bytes - pictures.bytes, segments: [pictures] },
    ],
    totals: { usable_bytes: internal.usable_bytes + external.usable_bytes, used_bytes: chat.bytes, reserved_bytes: pictures.bytes, free_bytes: internal.usable_bytes + external.usable_bytes - chat.bytes - pictures.bytes },
  },
  guaranteed: {
    ok: true, shortfalls: [], unavailable: [{ feature: "pictures", reason: "pictures needs the external device" }],
    placements: [place("chat", "chat", chat.label, internal.id, chat.bytes, "resident")],
    devices: [{ ...internal, reserve_bytes: 0, free_bytes: internal.usable_bytes - chat.bytes, segments: [chat] }],
    totals: { usable_bytes: internal.usable_bytes, used_bytes: chat.bytes, reserved_bytes: 0, free_bytes: internal.usable_bytes - chat.bytes },
  },
};
