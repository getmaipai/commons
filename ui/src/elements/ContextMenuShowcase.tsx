import { Copy, Download, FolderOpen, Trash2 } from "lucide-react";
import { ContextMenu } from "./context-menu";
import type { ContextMenuItem } from "./context-menu";
import { ShortcutKeys } from "./shortcut-keys";
import { HIT_FLOOR } from "@/kit/utils";
import { i18n } from "@/kit/i18n";

const menuItems: ContextMenuItem[] = [
  { id: "open", label: i18n._({ id: "ui.Open collection", message: "Open collection" }), icon: FolderOpen, shortcut: ["Mod", "O"] },
  { id: "copy", label: i18n._({ id: "ui.Copy link", message: "Copy link" }), icon: Copy, shortcut: ["Mod", "Shift", "C"] },
  { id: "export", label: i18n._({ id: "ui.Export pictures", message: "Export pictures" }), icon: Download, meta: i18n._({ id: "ui.Under 1 min", message: "Under 1 min" }) },
  { separator: true },
  { id: "share", label: i18n._({ id: "ui.Share with family", message: "Share with family" }), disabledReason: i18n._({ id: "ui.Sharing is available after this collection is saved", message: "Sharing is available after this collection is saved" }) },
  { id: "more", label: i18n._({ id: "ui.More options", message: "More options" }), children: [{ id: "download", label: i18n._({ id: "ui.Download originals", message: "Download originals" }), onSelect: () => {} }] },
  { id: "delete", label: i18n._({ id: "ui.Delete collection", message: "Delete collection" }), icon: Trash2, danger: true, onSelect: () => {} },
];

export function ContextMenuShowcase() {
  return <div className="flex flex-col gap-4">
    <ContextMenu items={menuItems}>
      <button type="button" className={`relative min-h-11 w-full rounded-xl border border-border bg-card p-4 text-left text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary ${HIT_FLOOR}`}>{i18n._({ id: "ui.Right-click or long-press this collection", message: "Right-click or long-press this collection" })}</button>
    </ContextMenu>
    <p className="text-xs text-muted-foreground">{i18n._({ id: "ui.Shortcut keycaps:", message: "Shortcut keycaps:" })} <ShortcutKeys keys={["Mod", "Shift", "Z"]} platform="mac" /></p>
  </div>;
}
