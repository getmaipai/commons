import { useSyncExternalStore } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/kit/ui/toggle-group";
import { getIcon } from "@/kit/icons";
import { i18n } from "@/kit/i18n";

export type CardView = "wide" | "tall" | "list";

const KEY = "maipai:card-view";
/** The grid's tile width for each view; list needs none. Wide is about three across on a laptop. */
export const CARD_VIEW_TILE: Record<Exclude<CardView, "list">, number> = { wide: 320, tall: 190 };

const listeners = new Set<() => void>();

function read(): CardView {
  try {
    const stored = window.localStorage.getItem(KEY);
    return stored === "tall" || stored === "list" ? stored : "wide";
  } catch {
    return "wide";
  }
}

let memory: CardView | undefined;

function write(next: CardView): void {
  memory = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    // Blocked storage: the choice lasts until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** One choice for every shelf that follows it, kept on this device. */
export function useCardView(): [CardView, (next: CardView) => void] {
  const view = useSyncExternalStore(subscribe, () => memory ?? read(), () => "wide" as const);
  return [view, write];
}

/** Tall, wide or list cards. */
export function CardViewToggle() {
  const [view, setView] = useCardView();
  const options = [
    { value: "wide", icon: "rectangle-horizontal", label: i18n._({ id: "ui.Wide cards", message: "Wide cards" }) },
    { value: "tall", icon: "rectangle-vertical", label: i18n._({ id: "ui.Tall cards", message: "Tall cards" }) },
    { value: "list", icon: "list", label: i18n._({ id: "ui.List", message: "List" }) },
  ] as const;
  return (
    <ToggleGroup type="single" variant="segmented" value={view} aria-label={i18n._({ id: "ui.Card shape", message: "Card shape" })}
      onValueChange={(value) => { const next = options.find((option) => option.value === value); if (next) setView(next.value); }}>
      {options.map((option) => {
        const Icon = getIcon(option.icon);
        return <ToggleGroupItem key={option.value} value={option.value} aria-label={option.label} title={option.label}><Icon className="size-4" aria-hidden /></ToggleGroupItem>;
      })}
    </ToggleGroup>
  );
}
