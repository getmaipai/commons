"use client";

// K3 story: the Equalizer vertical and horizontal, with the On switch off, a preset slot, no curve, a disabled reason and a
// narrow host. Check at 375 and desktop in both themes; "0 dB" and "+12 dB" must never wrap.
import { useState, type ReactNode } from "react";
import { Button } from "@/kit/ui/button";
import { i18n } from "@/kit/i18n";
import { Equalizer } from "./equalizer";

const BANDS = [60, 170, 500, 1500, 5000, 12000] as const;
const PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0, 0],
  "Bass boost": [6, 4, 1, 0, 0, 0],
  "Bright voice": [-3, -1, 0, 3, 5, 4],
};

const PRESET_LABEL: Record<string, () => string> = {
  Flat: () => i18n._({ id: "ui.EqualizerShowcase.preset.flat", message: "Flat" }),
  "Bass boost": () => i18n._({ id: "ui.EqualizerShowcase.preset.bass", message: "Bass boost" }),
  "Bright voice": () => i18n._({ id: "ui.EqualizerShowcase.preset.voice", message: "Bright voice" }),
};

function Heading({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 mt-6 text-sm font-medium text-muted-foreground first:mt-0">{children}</h2>;
}

export function EqualizerShowcase() {
  const [gains, setGains] = useState<number[]>([6, 4, 1, 0, -2, 3]);
  const [on, setOn] = useState(true);
  const [flatGains, setFlatGains] = useState<number[]>(PRESETS.Flat!);
  const [narrow, setNarrow] = useState<number[]>([12, -12, 0.5, 0, 0, -0.5]);
  return (
    <div className="flex flex-col gap-2">
      <Heading>{i18n._({ id: "ui.EqualizerShowcase.h1", message: "Vertical, with curve, On switch and a preset slot" })}</Heading>
      <Equalizer
        bandsHz={BANDS}
        gains={gains}
        onChange={setGains}
        enabled={on}
        onEnabledChange={setOn}
        presets={Object.entries(PRESETS).map(([name, g]) => <Button key={name} type="button" size="sm" variant="secondary" disabled={!on} onClick={() => setGains(g)}>{PRESET_LABEL[name]?.()}</Button>)}
      />
      <Heading>{i18n._({ id: "ui.EqualizerShowcase.h2", message: "Horizontal" })}</Heading>
      <Equalizer bandsHz={BANDS} gains={flatGains} onChange={setFlatGains} orientation="horizontal" />
      <Heading>{i18n._({ id: "ui.EqualizerShowcase.h3", message: "No curve" })}</Heading>
      <Equalizer bandsHz={BANDS} gains={flatGains} onChange={setFlatGains} showCurve={false} />
      <Heading>{i18n._({ id: "ui.EqualizerShowcase.h4", message: "Disabled with a reason" })}</Heading>
      <Equalizer bandsHz={BANDS} gains={[0, 0, 4, 0, 0, 0]} onChange={() => {}} disabledReason={i18n._({ id: "ui.EqualizerShowcase.reason", message: "Wait for the stems to finish." })} />
      <Heading>{i18n._({ id: "ui.EqualizerShowcase.h5", message: "Narrow host (scrolls sideways, readouts stay on one line)" })}</Heading>
      <div className="w-60 rounded-lg border p-2"><Equalizer bandsHz={BANDS} gains={narrow} onChange={setNarrow} /></div>
    </div>
  );
}
