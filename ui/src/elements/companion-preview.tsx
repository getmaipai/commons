import React, { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/kit/ui/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/kit/ui/hover-card";
import { Input } from "@/kit/ui/input";
import { icons } from "@/kit/icons";
import { i18n } from "@/kit/i18n"

export interface CompanionPreviewProps {
  name: string;
  trigger: ReactNode;
  ready?: boolean;
  context?: string;
  lastLine?: string;
  askPlaceholder: string;
  onAsk: (text: string) => void;
  onMic?: () => void;
  action?: ReactNode;
  openDelay?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  listeningLine?: string;
  onTurnOff?: () => void;
  hoverCard?: "default" | "intent" | "off";
}

export function CompanionPreview({ name, trigger, ready, context, lastLine, askPlaceholder, onAsk, onMic, action, openDelay = 300, open, onOpenChange, listeningLine, onTurnOff, hoverCard = "default" }: CompanionPreviewProps) {
  const [text, setText] = useState("");
  const Mic = icons.mic;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    onAsk(value);
    setText("");
  };

  const [intentOpen, setIntentOpen] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [paneOpening, setPaneOpening] = useState(false);
  const [hovering, setHovering] = useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requestOpenChange = (value: boolean) => { if (hoverCard !== "intent") onOpenChange?.(value); };
  const previewOpen = hoverCard === "off" ? false : hoverCard === "intent" ? intentOpen && hovering && !pressed && !paneOpening : open;
  return <HoverCard openDelay={hoverCard === "intent" ? 0 : hoverCard === "off" ? 0 : openDelay} open={previewOpen} onOpenChange={requestOpenChange}>
    <HoverCardTrigger asChild onPointerDown={() => { setPressed(true); setHovering(false); setPaneOpening(true); setIntentOpen(false); if (timer.current) clearTimeout(timer.current); }} onPointerUp={() => setPressed(false)} onPointerLeave={() => { setHovering(false); setPaneOpening(false); setIntentOpen(false); if (timer.current) clearTimeout(timer.current); }} onPointerEnter={(event) => { if (hoverCard === "intent" && event.pointerType !== "touch" && !pressed && !paneOpening) { setHovering(true); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setIntentOpen(true), 300); } }} onFocus={() => { setHovering(false); if (hoverCard === "intent") setIntentOpen(false); }} onMouseEnter={() => { if (hoverCard === "intent" && !pressed && !paneOpening) { setHovering(true); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setIntentOpen(true), 300); } }} onMouseLeave={() => { setHovering(false); setIntentOpen(false); if (timer.current) clearTimeout(timer.current); }}>{trigger}</HoverCardTrigger>
    <HoverCardContent align="end" className="w-80">
      {listeningLine ? <div className="mb-3 flex items-center justify-between gap-3 border-b border-border pb-3">
        <p className="text-sm text-foreground">{listeningLine}</p>
        {onTurnOff ? <Button type="button" variant="outline" size="sm" onClick={onTurnOff}>{i18n._({ id: "ui.Turn off", message: "Turn off" })}</Button> : null}
      </div> : null}
      <div className="flex items-center gap-2">
        <h3 className="min-w-0 flex-1 truncate font-medium">{name}</h3>
        {ready ? <span className="text-sm text-muted-foreground">{i18n._({ id: "ui.Ready", message: "Ready" })}</span> : null}
      </div>
      {context ? <p className="mt-1 text-sm text-muted-foreground">{context}</p> : null}
      {lastLine ? <p className="mt-2 text-sm text-foreground">{lastLine}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
      <form className="mt-3 flex items-center gap-2" onSubmit={submit}>
        <Input aria-label={i18n._({ id: "ui.Ask {name}", message: "Ask {name}", values: { name } })} placeholder={askPlaceholder} value={text} onChange={(event) => setText(event.target.value)} />
        {onMic ? <Button type="button" variant="ghost" size="icon-sm" aria-label={i18n._({ id: "ui.Use microphone", message: "Use microphone" })} onClick={onMic}><Mic aria-hidden="true" /></Button> : null}
        <Button type="submit" size="icon-sm" aria-label={i18n._({ id: "ui.Send to {name}", message: "Send to {name}", values: { name } })} disabled={!text.trim()}><icons.send aria-hidden="true" /></Button>
      </form>
    </HoverCardContent>
  </HoverCard>;
}
