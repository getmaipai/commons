// The break card a player draws while it waits out a commercial it will not show: the item's own art drifting behind a
// countdown, a few things already known about it, and a soft pad of our own (synthesized here, so there is no file to license).
import { useEffect, useState } from "react";
import { i18n } from "@/kit/i18n";
import { getIcon } from "@/kit/icons";
import { SafeImage } from "@/kit/primitives/SafeImage";
import { Button } from "@/kit/ui/button";

export interface WaitingPanel { heading: string; lines: string[] }
export interface WaitingState {
  /** When the item may start, in epoch milliseconds. */
  until: number;
  art?: string;
  panels?: WaitingPanel[];
  /** Play the soft pad. Silent wherever the browser blocks sound that nothing asked for. */
  music?: boolean;
  onMusic?: (on: boolean) => void;
  onBack?: () => void;
}

const PANEL_EVERY_MS = 8000;
const CHORDS = [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392], [174.61, 261.63, 329.63, 440], [196, 246.94, 293.66, 392]];

function useAmbientPad(on: boolean) {
  useEffect(() => {
    const Context = typeof window === "undefined" ? undefined : window.AudioContext;
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.setValueAtTime(0, context.currentTime);
    master.gain.linearRampToValueAtTime(0.05, context.currentTime + 2);
    master.connect(context.destination);
    let step = 0;
    const chord = () => {
      const at = context.currentTime;
      for (const frequency of CHORDS[step++ % CHORDS.length]!) {
        const voice = context.createOscillator(), swell = context.createGain();
        voice.type = "sine";
        voice.frequency.value = frequency / 2;
        swell.gain.setValueAtTime(0, at);
        swell.gain.linearRampToValueAtTime(0.22, at + 2.5);
        swell.gain.linearRampToValueAtTime(0, at + 7);
        voice.connect(swell).connect(master);
        voice.start(at);
        voice.stop(at + 7.1);
      }
    };
    chord();
    const timer = setInterval(chord, 5000);
    return () => {
      clearInterval(timer);
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setValueAtTime(master.gain.value, context.currentTime);
      master.gain.linearRampToValueAtTime(0, context.currentTime + 0.6);
      setTimeout(() => { void context.close().catch(() => {}); }, 700);
    };
  }, [on]);
}

export function WaitingCard({ waiting, title }: { waiting: WaitingState; title: string }) {
  const [now, setNow] = useState(() => Date.now());
  const [music, setMusic] = useState(waiting.music === true);
  const [span] = useState(() => Math.max(1, waiting.until - Date.now()));
  const [shownAt] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(timer); }, []);
  useAmbientPad(music);
  const left = Math.ceil((waiting.until - now) / 1000);
  const panels = (waiting.panels ?? []).filter((panel) => panel.lines.length > 0);
  const panel = span >= 5000 && left > 0 && panels.length > 0 ? panels[Math.floor((now - shownAt) / PANEL_EVERY_MS) % panels.length]! : null;
  const around = 2 * Math.PI * 20;
  const MusicIcon = getIcon(music ? "volume-2" : "volume-x");
  const musicLabel = music
    ? i18n._({ id: "ui.Mute the waiting music", message: "Mute the waiting music" })
    : i18n._({ id: "ui.Play the waiting music", message: "Play the waiting music" });
  return (
    <div data-slot="waiting-card" className="dark absolute inset-0 z-40 overflow-hidden bg-background text-foreground">
      {waiting.art ? <SafeImage src={waiting.art} alt="" kind="video" className="absolute inset-0 size-full object-cover motion-safe:animate-[waiting-drift_8s_ease-in-out_infinite_alternate]" /> : null}
      <div aria-hidden className="absolute inset-0 bg-background/60" />
      <div className="relative flex size-full flex-col items-center justify-center gap-3 p-4 text-center">
        <svg viewBox="0 0 48 48" className="size-12 -rotate-90" aria-hidden>
          <circle cx="24" cy="24" r="20" fill="none" strokeWidth="3" className="stroke-foreground/20" />
          <circle cx="24" cy="24" r="20" fill="none" strokeWidth="3" strokeLinecap="round" className={left > 0 ? "stroke-foreground" : "stroke-foreground/60 motion-safe:animate-pulse"}
            strokeDasharray={around} strokeDashoffset={left > 0 ? around * (1 - Math.min(1, (waiting.until - now) / span)) : 0} />
        </svg>
        <p role="status" className="text-lg font-semibold">
          {i18n._({ id: "ui.Commercial break", message: "Commercial break" })}
          <span className="block text-2xl tabular-nums">
            {left > 0 ? i18n._({ id: "ui.Starts in {seconds} s", message: "Starts in {seconds} s", values: { seconds: left } }) : i18n._({ id: "ui.Almost back", message: "Almost back" })}
          </span>
        </p>
        <p className="max-w-md truncate text-sm text-muted-foreground">{title}</p>
        <p className="text-sm text-muted-foreground max-sm:hidden">{i18n._({ id: "ui.We are sitting this one out for you", message: "We are sitting this one out for you" })}</p>
      </div>
      {panel ? (
        <div data-slot="waiting-panel" className="surface-float absolute bottom-3 start-3 w-80 max-w-[60%] p-3 text-start max-sm:hidden">
          <p className="text-sm font-semibold">{panel.heading}</p>
          <ul className="text-sm text-muted-foreground">{panel.lines.slice(0, 3).map((line) => <li key={line} className="truncate">{line}</li>)}</ul>
        </div>
      ) : null}
      <div className="absolute end-3 top-3 flex items-center gap-2">
        <Button type="button" variant="secondary" size="sm" aria-label={musicLabel} title={musicLabel} onClick={() => { setMusic(!music); waiting.onMusic?.(!music); }}><MusicIcon aria-hidden /></Button>
        {waiting.onBack ? <Button type="button" variant="secondary" size="sm" onClick={waiting.onBack}>{i18n._({ id: "ui.Back", message: "Back" })}</Button> : null}
      </div>
    </div>
  );
}
