"use client";

import { useId, useState } from "react";
import { Button } from "@/kit/ui/button";
import { Switch } from "@/kit/ui/switch";
import { i18n } from "@/kit/i18n";

export interface GenerateProps {
  prompt: string;
  length_s: number;
  limits: { min: number; max: number; step: number };
  onPrompt: (prompt: string) => void;
  onLength: (length: number) => void;
  onGenerate: () => void;
  note?: string;
  disabledReason?: string;
}

export function TrackStudioGenerate({ generate }: { generate: GenerateProps }) {
  const id = useId();
  const [enhance, setEnhance] = useState(false);
  const disabled = !!generate.disabledReason;
  const adjust = (by: number) => generate.onLength(Math.min(generate.limits.max, Math.max(generate.limits.min, generate.length_s + by)));
  return <section data-slot="track-studio-generate" className="grid gap-3 rounded-[var(--radius-console)] border border-[var(--elevation-hairline)] bg-[var(--surface-glass)] p-3 focus-within:border-[var(--accent-line)]">
    <label htmlFor={id} className="sr-only">{i18n._({ id: "ui.Generation prompt", message: "Generation prompt" })}</label>
    <textarea id={id} value={generate.prompt} onChange={(e) => generate.onPrompt(e.target.value)} placeholder={i18n._({ id: "ui.Describe this clip", message: "Describe this clip" })} className="min-h-[68px] max-h-[68px] resize-none overflow-y-auto bg-transparent text-[13px] leading-5 outline-none" />
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex h-8 items-center gap-2 rounded-full bg-muted px-2 text-sm">
        <button type="button" aria-label={i18n._({ id: "ui.Shorter clip", message: "Shorter clip" })} disabled={generate.length_s <= generate.limits.min} onClick={() => adjust(-generate.limits.step)} className="relative size-6 before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-[''] [@media(pointer:coarse)]:before:inset-[-8px]">−</button>
        <span className="tabular-nums">{generate.length_s} s</span>
        <button type="button" aria-label={i18n._({ id: "ui.Longer clip", message: "Longer clip" })} disabled={generate.length_s >= generate.limits.max} onClick={() => adjust(generate.limits.step)} className="relative size-6 before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-[''] [@media(pointer:coarse)]:before:inset-[-8px]">+</button>
      </div>
      <label className="flex items-center gap-2 text-sm"><Switch checked={enhance} onCheckedChange={setEnhance} />{i18n._({ id: "ui.Enhance", message: "Enhance" })}</label>
      <span data-slot="track-studio-generate-note" className="min-h-5 flex-1 text-xs text-muted-foreground" aria-live="polite">{generate.note ?? generate.disabledReason ?? " "}</span>
      <Button type="button" disabled={disabled} onClick={generate.onGenerate} className="h-[52px] min-w-[156px] rounded-[var(--radius-dock)] max-[759px]:h-11 max-[759px]:min-w-0 max-[759px]:flex-1 max-[759px]:rounded-[12px]">{i18n._({ id: "ui.Generate", message: "Generate" })}</Button>
    </div>
  </section>;
}
