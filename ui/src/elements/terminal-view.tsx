"use client";

import { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import { cn } from "cn";

/** One live terminal session: it writes bytes into the view and takes what the person types. */
export type TerminalLink = {
  write: (data: string) => void;
  resize: (cols: number, rows: number) => void;
  subscribe: (onData: (chunk: string | Uint8Array) => void) => () => void;
};

const SURFACE =
  "bg-foreground text-background dark:bg-popover dark:text-popover-foreground font-mono rounded-2xl overflow-hidden p-3 min-h-64 w-full";

export function TerminalView({ link, status, label, className }: { link: TerminalLink | null; status?: string; label: string; className?: string }) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!link) return;
    const host = hostRef.current;
    const surface = surfaceRef.current;
    if (!host || !surface) return;

    // The colors and the font come from the container's computed style, so a look or a mode change reaches the terminal.
    const computed = getComputedStyle(surface);
    const term = new Terminal({
      convertEol: true,
      fontFamily: computed.fontFamily,
      theme: { background: computed.backgroundColor, foreground: computed.color, cursor: computed.color },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(host);
    fit.fit();
    link.resize(term.cols, term.rows);
    const typed = term.onData(link.write);
    const unsubscribe = link.subscribe((chunk) => term.write(chunk));
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => {
      fit.fit();
      link.resize(term.cols, term.rows);
    });
    observer?.observe(host);

    return () => {
      unsubscribe();
      typed.dispose();
      observer?.disconnect();
      fit.dispose();
      term.dispose();
    };
  }, [link]);

  return (
    <div role="group" aria-label={label} data-slot="terminal-view" className={cn("flex w-full flex-col gap-2", className)}>
      <div ref={surfaceRef} className={cn(SURFACE)}>
        <div ref={hostRef} data-slot="terminal-view-host" className="h-full w-full" />
      </div>
      {status ? <p role="status" data-slot="terminal-view-status" className="text-supporting text-muted-foreground">{status}</p> : null}
    </div>
  );
}