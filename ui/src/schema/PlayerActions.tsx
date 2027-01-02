// The row of buttons under a player. Actions that name a `menu` share one button, so the row stays short enough for one line; the
// quality choice joins the last menu, and stays a button of its own only where no action names one.
import { useState, type ReactNode } from "react";
import { i18n } from "@/kit/i18n";
import { getIcon } from "@/kit/icons";
import { useDispatchAction } from "@/kit/schema/actions";
import type { PlayerNode } from "@/kit/schema/types";
import { Button } from "@/kit/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/kit/ui/dropdown-menu";

type Row = Record<string, unknown>;
type PlayerAction = NonNullable<PlayerNode["actions"]>[number];
type Quality = NonNullable<PlayerNode["quality"]>;
type Dispatch = ReturnType<typeof useDispatchAction>["dispatch"];

const read = (item: Row, path: string) => path.split(".").reduce<unknown>((value, key) => (value as Row | undefined)?.[key], item);

// Icon over an 11 px label on a phone, so five fit across one line.
const BUTTON = "shrink-0 rounded-full px-4 max-sm:h-auto max-sm:min-h-12 max-sm:min-w-0 max-sm:flex-1 max-sm:flex-col max-sm:gap-0.5 max-sm:px-1 max-sm:py-1.5 max-sm:text-[0.6875rem]";

function qualityChoice(quality: Quality | undefined, item: Row) {
  if (!quality) return null;
  const raw = read(item, quality.options_field);
  const options = Array.isArray(raw) ? raw.filter((o): o is { label: string; value: string | number } => !!o && typeof (o as Row).label === "string") : [];
  if (options.length === 0) return null;
  const name = i18n._({ id: "ui.Quality", message: "Quality" });
  return { options, name, current: options.find((o) => o.value === read(item, quality.value_field))?.label };
}

export function PlayerActions({ actions, quality, item, dispatch, wrap, getPosition, children }: { actions: PlayerAction[]; quality?: Quality; item: Row; dispatch: Dispatch; wrap?: boolean; getPosition?: () => number; children?: ReactNode }) {
  const [busy, setBusy] = useState<string | null>(null);
  const shown = actions.filter((a) => !a.when_field || Boolean(read(item, a.when_field)));
  // One entry per button: a plain action, or a menu at the place its first action held.
  const entries: Array<PlayerAction | { menu: string }> = [];
  for (const action of shown) {
    if (!action.menu) entries.push(action);
    else if (!entries.some((entry) => "menu" in entry && !("action" in entry) && entry.menu === action.menu)) entries.push({ menu: action.menu });
  }
  const menus = entries.filter((entry): entry is { menu: string } => !("action" in entry));
  const lastMenu = menus[menus.length - 1]?.menu;
  const choice = qualityChoice(quality, item);

  const run = (a: PlayerAction) => {
    if (a.busy_label) setBusy(a.label);
    const on = a.field ? read(item, a.field) === true : false;
    // VIDEO-LD-05: `{position_s}` is the player's current time (whole tenths of a second) at the click; a whole-token argument stays a number.
    const base = a.field ? { ...item, on: !on } : item;
    const at = Math.round(Math.max(0, getPosition?.() ?? 0) * 10) / 10;
    const usesPosition = JSON.stringify(a.action).includes("{position_s}");
    dispatch(a.action, [usesPosition ? { ...base, position_s: at } : base], a.busy_label ? () => setBusy(null) : undefined, usesPosition ? { typedArgs: true } : undefined);
  };
  const face = (a: PlayerAction) => {
    const on = a.field ? read(item, a.field) === true : false;
    const Glyph = a.icon ? getIcon(a.icon) : null;
    return <>{Glyph ? <Glyph aria-hidden className={on ? "fill-current" : undefined} /> : null}{busy === a.label && a.busy_label ? a.busy_label : on && a.on_label ? a.on_label : a.label}</>;
  };
  const pick = (value: string | number) => dispatch(quality!.action, [{ ...item, value }]);
  const qualityItems = choice?.options.map((o) => <DropdownMenuItem key={o.value} onSelect={() => pick(o.value)}>{o.label}</DropdownMenuItem>);

  return (
    <div className={wrap ? "flex min-w-0 flex-wrap gap-2 pb-1" : "flex min-w-0 items-center gap-2 pb-1"} role="group" aria-label={i18n._({ id: "ui.Actions", message: "Actions" })} data-slot="player-actions">
      {/* The buttons scroll sideways in their own strip; the trailing child (Edit) sits outside it so it is never scrolled away. */}
      <div className={wrap ? "contents" : "flex min-w-0 flex-1 touch-pan-x gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain py-1 [scrollbar-width:none]"} data-slot="player-actions-strip">
        {entries.map((entry) => {
          if ("action" in entry) {
            return <Button key={entry.label} variant="secondary" size="sm" className={BUTTON} aria-pressed={entry.field ? read(item, entry.field) === true : undefined} disabled={busy !== null && entry.busy_label !== undefined && busy === entry.label} onClick={() => run(entry)}>{face(entry)}</Button>;
          }
          const inside = shown.filter((a) => a.menu === entry.menu);
          const icon = inside.find((a) => a.menu_icon)?.menu_icon;
          const Glyph = icon ? getIcon(icon) : null;
          return (
            <DropdownMenu key={entry.menu}>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="secondary" size="sm" className={BUTTON}>{Glyph ? <Glyph aria-hidden /> : null}{entry.menu}</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {inside.map((a) => <DropdownMenuItem key={a.label} onSelect={() => run(a)}>{face(a)}</DropdownMenuItem>)}
                {choice && entry.menu === lastMenu ? (
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>{choice.current ? `${choice.name}: ${choice.current}` : choice.name}</DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>{qualityItems}</DropdownMenuSubContent>
                  </DropdownMenuSub>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        })}
        {choice && !lastMenu ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="secondary" size="sm" className={BUTTON} aria-label={choice.name}>{choice.current ?? choice.name}</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">{qualityItems}</DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      {children ? <div className="flex shrink-0 items-center gap-2">{children}</div> : null}
    </div>
  );
}
