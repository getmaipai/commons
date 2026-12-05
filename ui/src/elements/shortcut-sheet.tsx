"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SearchIcon } from "lucide-react";
import { cn } from "cn";
import { i18n } from "@/kit/i18n";
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import { ShortcutKeys } from "./shortcut-keys";

export interface ShortcutSheetRow { label: string; keys: string | string[] }
export interface ShortcutSheetGroup { heading: string; rows: ShortcutSheetRow[] }
export interface ShortcutSheetTab { id: string; label: string; groups: ShortcutSheetGroup[] }

export function ShortcutSheet({ open, onOpenChange, tabs, title }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tabs: ShortcutSheetTab[];
  title: string;
}) {
  const [activeTab, setActiveTab] = useState(tabs[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const tab = tabs.find((item) => item.id === activeTab) ?? tabs[0];
  const groups = useMemo(() => (tab?.groups ?? []).map((group) => ({
    ...group,
    rows: group.rows.filter((row) => row.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())),
  })).filter((group) => group.rows.length > 0), [tab, query]);

  useEffect(() => {
    if (!tabs.some((item) => item.id === activeTab)) setActiveTab(tabs[0]?.id ?? "");
  }, [tabs, activeTab]);

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent variant="command" size="lg" showCloseButton={false} aria-describedby={undefined}
      className="surface-dialog h-[min(48rem,calc(100dvh-2rem))] max-w-[calc(100%-2rem)] overflow-hidden p-0 sm:max-w-5xl"
      onOpenAutoFocus={() => { returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; }}
      onCloseAutoFocus={(event) => { event.preventDefault(); if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus(); returnFocusRef.current = null; }}>
      <DialogTitle className="sr-only">{title}</DialogTitle>
      <div data-slot="shortcut-sheet" className="surface-dialog flex h-full min-h-0 flex-col overflow-hidden">
        <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-3 border-b border-border px-4 py-3 sm:flex-nowrap sm:px-6">
          <h2 className="shrink-0 text-base font-semibold">{title}</h2>
          <label className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-border px-2 sm:ml-auto sm:max-w-60">
            <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label={i18n._({ id: "ui.Search shortcuts", message: "Search shortcuts" })} placeholder={i18n._({ id: "ui.Search", message: "Search" })} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
          </label>
        </header>
        {tabs.length > 0 ? <div role="tablist" aria-label={i18n._({ id: "ui.Shortcut categories", message: "Shortcut categories" })} className="flex shrink-0 gap-2 overflow-x-auto overflow-y-hidden border-b border-border px-4 py-2 sm:px-6">
          {tabs.map((item) => <button key={item.id} type="button" role="tab" aria-selected={item.id === tab?.id} onClick={() => setActiveTab(item.id)} className={cn("min-h-7 shrink-0 rounded-full px-3 text-sm", item.id === tab?.id ? "bg-accent text-primary" : "text-muted-foreground hover:text-foreground")}>{item.label}</button>)}
        </div> : null}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {groups.length ? <div className="grid grid-cols-1 gap-6 min-[900px]:grid-cols-3 min-[900px]:gap-8">
            {groups.map((group) => <section key={group.heading} className="min-w-0">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group.heading}</h3>
              <div className="divide-y divide-border border-t border-border">{group.rows.map((row) => <div key={row.label} className="flex min-h-8 items-center justify-between gap-3 py-1 text-sm"><span className="min-w-0 truncate">{row.label}</span><ShortcutKeys keys={row.keys} className="shrink-0" /></div>)}</div>
            </section>)}
          </div> : <p className="py-8 text-center text-sm text-muted-foreground">{i18n._({ id: "ui.Nothing matches. Try fewer words.", message: "Nothing matches. Try fewer words." })}</p>}
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}
