import * as React from "react";

export type ShortcutPlatform = "mac" | "win" | "linux";
const MAC_KEYS: Record<string, string> = { Mod: "⌘", Shift: "⇧", Alt: "⌥", Enter: "↩", Backspace: "⌫", Delete: "⌦", Esc: "⎋", Tab: "⇥" };
const PC_KEYS: Record<string, string> = { Mod: "Ctrl", Shift: "Shift", Alt: "Alt", Enter: "Enter", Backspace: "Backspace", Delete: "Delete", Esc: "Esc", Tab: "Tab" };

function platformName(platform?: ShortcutPlatform | string): ShortcutPlatform {
  if (platform === "mac" || platform === "win" || platform === "linux") return platform;
  if (typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.platform)) return "mac";
  if (typeof navigator !== "undefined" && /Win/i.test(navigator.platform)) return "win";
  return "linux";
}

function normalize(keys: string | string[]): string[][] {
  const input = Array.isArray(keys) ? keys : [keys];
  const result: string[][] = [[]];
  for (const key of input) {
    if (key === "/") result.push([]);
    else result[result.length - 1]!.push(key);
  }
  return result.filter((combo) => combo.length > 0);
}

export function formatShortcut(keys: string | string[], platform?: ShortcutPlatform | string): string {
  const mac = platformName(platform) === "mac";
  return normalize(keys).map((combo) => combo.map((key) => (mac ? MAC_KEYS[key] : PC_KEYS[key]) ?? key).join(mac ? "" : "+")).join(" / ");
}

export function ShortcutKeys({ keys, platform, className }: { keys: string | string[]; platform?: ShortcutPlatform | string; className?: string }) {
  const mac = platformName(platform) === "mac";
  const combos = normalize(keys);
  const label = formatShortcut(keys, platform);
  return <span aria-label={label} className={className} data-slot="shortcut-keys" style={{ display: "inline-flex", alignItems: "center", gap: "var(--space-1)" }}>
    {combos.map((combo, comboIndex) => <React.Fragment key={`${combo.join("-")}-${comboIndex}`}>
      {comboIndex > 0 && <span aria-hidden="true" style={{ color: "var(--muted-foreground)", padding: "0 var(--space-1)" }}>/</span>}
      {combo.map((key, index) => <React.Fragment key={`${key}-${index}`}>
        {!mac && index > 0 && <span aria-hidden="true" style={{ color: "var(--muted-foreground)" }}>+</span>}
        <kbd style={{ display: "inline-flex", minWidth: "var(--size-keycap, 20px)", minHeight: "var(--size-keycap, 20px)", alignItems: "center", justifyContent: "center", padding: "0 var(--space-1)", borderRadius: "var(--radius-sm, 4px)", background: "var(--muted)", boxShadow: "inset 0 -1px var(--border)", color: "var(--foreground)", font: "500 12px/1 ui-monospace, monospace", fontVariantNumeric: "tabular-nums" }}>{(mac ? MAC_KEYS[key] : PC_KEYS[key]) ?? key}</kbd>
      </React.Fragment>)}
    </React.Fragment>)}
  </span>;
}
