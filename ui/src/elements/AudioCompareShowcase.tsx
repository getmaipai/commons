"use client";

// K1 story: the AudioCompare in its states. Sources are generated WAV data URIs (two short tones), so it plays with no files; the peaks are
// made up. Look at it in both themes at 1440 and 375: take A|B, controlled with prefer, and a result next to its original with actions.
import { useState } from "react";
import { Button } from "@/kit/ui/button";
import { AudioCompare, type AudioCompareSide } from "./audio-compare";

const d = (s: string) => s;

const tone = (hz: number): string => {
  const rate = 8000, n = rate * 4;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const text = (at: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)); };
  text(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); text(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.sin((2 * Math.PI * hz * i) / rate) * 6000), true);
  let bin = "";
  for (const byte of new Uint8Array(buf)) bin += String.fromCharCode(byte);
  return `data:audio/wav;base64,${btoa(bin)}`;
};
const bars = (seed: number) => Array.from({ length: 80 }, (_, i) => Math.abs(Math.sin(i * 0.37 + seed)) * 0.7 + 0.2 * Math.abs(Math.sin(i * 1.3 + seed)) + 0.05);

const TAKE_A = { url: tone(330), label: d("Take 1"), peaks: bars(1) };
const TAKE_B = { url: tone(440), label: d("Take 2"), peaks: bars(3) };
const ORIGINAL = { url: tone(330), label: d("Original"), peaks: bars(1) };
const RESULT = { url: tone(523), label: d("Result"), peaks: bars(5) };

function Heading({ children }: { children: string }) {
  return <h2 className="text-muted-foreground mt-6 mb-2 text-sm font-medium first:mt-0">{children}</h2>;
}

export function AudioCompareShowcase() {
  const [pref, setPref] = useState<AudioCompareSide | null>(null);
  const [side, setSide] = useState<AudioCompareSide>("a");
  const [saved, setSaved] = useState<string>("");
  return (
    <div className="flex max-w-2xl flex-col p-4" data-testid="audio-compare-showcase">
      <Heading>{d("Two takes, mark one as preferred (controlled)")}</Heading>
      <AudioCompare a={TAKE_A} b={TAKE_B} side={side} onSideChange={setSide} preferred={pref} onPrefer={setPref} />
      <Heading>{d("A result next to its original, with actions")}</Heading>
      <AudioCompare
        a={ORIGINAL}
        b={RESULT}
        side="b"
        actions={
          <>
            <Button type="button" className="rounded-full" onClick={() => setSaved(d("Saved as a new version"))}>{d("Save as a new version")}</Button>
            <Button type="button" variant="secondary" className="rounded-full" onClick={() => setSaved(d("Discarded"))}>{d("Discard")}</Button>
            <span className="text-muted-foreground text-sm" role="status">{saved}</span>
          </>
        }
      />
      <Heading>{d("No waveform given")}</Heading>
      <AudioCompare a={{ url: TAKE_A.url, label: d("Before") }} b={{ url: TAKE_B.url, label: d("After") }} />
    </div>
  );
}
