import { i18n } from "@/kit/i18n"
import { useState, type ReactNode } from "react";
import { Button } from "@/kit/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/kit/ui/avatar";
import { Avatar as SeededAvatar } from "@/kit/primitives/Avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/kit/ui/dropdown-menu";
import { Input } from "@/kit/ui/input";
import { icons } from "@/kit/icons";
import { cn } from "@/kit/utils";

export interface ChatHeaderChoice {
  value: string;
  label: string;
  /** The companion's face; a seeded illustrated face is used when absent or unavailable. */
  imageUrl?: string;
  /** Seed for the illustrated face; defaults to `value`. */
  seed?: string;
  description?: string;
  hint?: string;
}

export interface ChatHeaderProps {
  /** Leaves room at the end for a control the shell draws at the top right of the workspace (the notification bell and account avatar, about 7rem wide). */
  /** `"compact"` reserves only the bell (about 5rem): use it where the shell shows the bell alone, so the action group sits beside it and the companion keeps its room. */
  reserveEnd?: boolean | "compact";
  name: string;
  media: ReactNode;
  /** Picture slot size; defaults to the existing 36px size. */
  mediaSize?: "sm" | "md" | "lg";
  /** Optional muted line beneath the name; omitted without affecting the header height. */
  activityLine?: string;
  /** Opens the identity details separately from the companion picker. */
  onOpenIdentity?: () => void;
  /** Opens the companion pane; when supplied, the identity is rendered as a single pane button. */
  onOpenCompanionPane?: () => void;
  /** Whether the companion pane is open, forwarded to the pill button as aria-expanded. */
  companionPane?: "closed" | "open";
  onMenu?: () => void;
  onCall?: () => void;
  /** Rendered immediately left of the Call button (for example a conversation actions menu). */
  actions?: ReactNode;
  /** Rendered after the existing right-hand actions as the final item in the header row. */
  end?: ReactNode;
  /** Forwarded to the menu button as aria-expanded. */
  menuExpanded?: boolean;
  /** Forwarded to the menu button as aria-controls. */
  menuControls?: string;
  /** Optional menu content for changing the current companion. */
  identityMenu?: ReactNode;
  /** Companion choices drawn as a radio list with each face beside its name; used in place of `identityMenu` content. */
  identityChoices?: ChatHeaderChoice[];
  /** The selected choice's `value`. */
  identityValue?: string;
  onIdentityChange?: (value: string) => void;
  /** Accessible label for the companion picker. */
  identityLabel?: string;
  identityIntro?: string;
  identitySearchLabel?: string;
  identitySearchPlaceholder?: string;
  identityNotice?: string;
  identityFooter?: ReactNode;
  pinPickerFooter?: boolean;
  identityOpensPicker?: boolean;
  /** `"stacked"` puts the picture above the name, centered in the header with even space at both sides. Default `"inline"`. */
  identityLayout?: "inline" | "stacked";
  /** Rendered at the left, after the menu button (for example the conversation's title). */
  start?: ReactNode;
}

export function ChatHeader({ reserveEnd, name, media, mediaSize = "sm", activityLine, onOpenIdentity, onOpenCompanionPane, companionPane, onMenu, onCall, actions, end, menuExpanded, menuControls, identityMenu, identityChoices, identityValue, onIdentityChange, identityLabel = i18n._({ id: "ui.Change companion", message: "Change companion" }), identityIntro, identitySearchLabel, identitySearchPlaceholder, identityNotice, identityFooter, pinPickerFooter, identityOpensPicker, identityLayout = "inline", start }: ChatHeaderProps) {
  const stacked = identityLayout === "stacked";
  const [search, setSearch] = useState("");
  const searchable = Boolean(identityChoices && identitySearchLabel && identityChoices.length > 5);
  const filteredChoices = identityChoices?.filter((choice) => `${choice.label} ${choice.description ?? ""}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const MenuIcon = icons.menu;
  const CallIcon = icons.phone;
  const ChevronDownIcon = icons["chevron-down"];
  const mediaClass = mediaSize === "lg" ? "size-16" : mediaSize === "md" ? "size-12" : "size-9";
  const StackedChevron = icons["chevron-right"] ?? icons["chevron-down"];
  const identity = <>
    {media == null || media === false ? null : <span className={cn("flex shrink-0 items-center justify-center rounded-full", mediaClass, mediaSize === "sm" ? "overflow-hidden" : "overflow-visible mx-1")}>{media}</span>}
    <span className={cn("flex min-w-0 flex-col", stacked ? "max-w-full items-center text-center" : "flex-1 text-left")}><span className={cn("text-sm font-medium", stacked ? "flex max-w-full items-center gap-0.5" : "truncate")}>{stacked ? <><span className="truncate">{name}</span>{onOpenCompanionPane ? <StackedChevron aria-hidden="true" className="size-4 shrink-0" /> : null}</> : name}</span>{activityLine ? <span className="min-w-0 truncate text-xs text-muted-foreground">{activityLine}</span> : null}{identityNotice ? <span role="status" aria-live="polite" className="truncate text-xs text-muted-foreground">{identityNotice}</span> : null}</span>
  </>;
  const identityControl = onOpenIdentity && !identityOpensPicker ? <Button variant="ghost" size="sm" aria-label={i18n._({ id: "ui.Open {name}", message: "Open {name}", values: { name } })} onClick={onOpenIdentity} className="min-w-0 justify-center gap-2 px-2">{identity}</Button> : identity;
  const CompanionChevron = icons["chevron-right"] ?? icons["chevron-down"];
  const companionPanePill = onOpenCompanionPane ? <Button variant="ghost" size="sm" aria-label={i18n._({ id: "ui.Companion settings", message: "Companion settings" })} aria-expanded={companionPane === "open"} onClick={onOpenCompanionPane} height={stacked ? "auto" : undefined} className={stacked ? "shrink min-w-0 max-w-full overflow-hidden flex-col justify-center gap-0.5 rounded-xl px-3 py-1" : "me-2 h-10 shrink min-w-0 max-w-full overflow-hidden justify-center gap-2 rounded-full px-3"}>{identity}{stacked ? null : <CompanionChevron aria-hidden="true" className="size-4 shrink-0" />}</Button> : null;
  const pickerChoices = <div data-picker-scroll-region={pinPickerFooter ? "" : undefined} className={cn(pinPickerFooter && "max-h-[min(60vh,24rem)] overflow-y-auto overscroll-contain")}>
    {identityIntro ? <p className="px-3 py-2 text-xs text-muted-foreground">{identityIntro}</p> : null}
    {searchable ? <div className="p-2" onKeyDown={(event) => event.stopPropagation()}><Input aria-label={identitySearchLabel} placeholder={identitySearchPlaceholder} value={search} onChange={(event) => setSearch(event.currentTarget.value)} onKeyDown={(event) => event.stopPropagation()} /></div> : null}
    {filteredChoices?.length ? <DropdownMenuRadioGroup value={identityValue} onValueChange={onIdentityChange}>
      {filteredChoices.map((choice) => <DropdownMenuRadioItem key={choice.value} value={choice.value} className="min-h-12 gap-3">
        {choice.imageUrl ? <Avatar aria-hidden="true" className="size-9"><AvatarImage src={choice.imageUrl} alt="" /><AvatarFallback><SeededAvatar name={choice.label} seed={choice.seed ?? choice.value} className="size-9" /></AvatarFallback></Avatar> : <SeededAvatar name={choice.label} seed={choice.seed ?? choice.value} className="size-9" />}
        <span className="flex min-w-0 flex-1 flex-col text-left"><span className="truncate">{choice.label}</span>{choice.description ? <span className="truncate text-xs font-normal text-muted-foreground">{choice.description}</span> : null}</span>
        {choice.hint ? <span className="shrink-0 text-xs font-normal text-muted-foreground">{choice.hint}</span> : null}
      </DropdownMenuRadioItem>)}
    </DropdownMenuRadioGroup> : searchable && search ? <p className="px-3 py-2 text-sm text-muted-foreground">{i18n._({ id: "ui.No companion matches. Clear the search to see them all.", message: "No companion matches. Clear the search to see them all." })}</p> : null}
  </div>;
  const picker = identityChoices ? <>
    {pinPickerFooter ? pickerChoices : <>{identityIntro ? <p className="px-3 py-2 text-xs text-muted-foreground">{identityIntro}</p> : null}{searchable ? <div className="p-2" onKeyDown={(event) => event.stopPropagation()}><Input aria-label={identitySearchLabel} placeholder={identitySearchPlaceholder} value={search} onChange={(event) => setSearch(event.currentTarget.value)} onKeyDown={(event) => event.stopPropagation()} /></div> : null}{filteredChoices?.length ? <DropdownMenuRadioGroup value={identityValue} onValueChange={onIdentityChange}>{filteredChoices.map((choice) => <DropdownMenuRadioItem key={choice.value} value={choice.value} className="min-h-12 gap-3">{choice.imageUrl ? <Avatar aria-hidden="true" className="size-9"><AvatarImage src={choice.imageUrl} alt="" /><AvatarFallback><SeededAvatar name={choice.label} seed={choice.seed ?? choice.value} className="size-9" /></AvatarFallback></Avatar> : <SeededAvatar name={choice.label} seed={choice.seed ?? choice.value} className="size-9" />}<span className="flex min-w-0 flex-1 flex-col text-left"><span className="truncate">{choice.label}</span>{choice.description ? <span className="truncate text-xs font-normal text-muted-foreground">{choice.description}</span> : null}</span>{choice.hint ? <span className="shrink-0 text-xs font-normal text-muted-foreground">{choice.hint}</span> : null}</DropdownMenuRadioItem>)}</DropdownMenuRadioGroup> : searchable && search ? <p className="px-3 py-2 text-sm text-muted-foreground">{i18n._({ id: "ui.No companion matches. Clear the search to see them all.", message: "No companion matches. Clear the search to see them all." })}</p> : null}</>}
    {identityFooter ? <><DropdownMenuSeparator />{identityFooter}</> : null}
  </> : identityMenu;
  // Stacked keeps the picture in the true middle: the two sides are equal, so the room the shell takes is left inside the end side only.
  return <header className={cn("grid min-h-14 w-full min-w-0 items-center gap-2 px-4", stacked ? "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] py-1" : "grid-cols-[1fr_auto_1fr]", !stacked && (reserveEnd === "compact" ? "pe-20" : reserveEnd && "pe-28"))}>
    <div className={cn("flex items-center justify-self-start", (stacked || start) && "w-full min-w-0 gap-1", stacked && "min-h-10 self-start")}>{onMenu ? <Button variant="ghost" size="icon" aria-label={i18n._({ id: "ui.Open menu", message: "Open menu" })} aria-expanded={menuExpanded} aria-controls={menuControls} onClick={onMenu}><MenuIcon aria-hidden="true" /></Button> : null}{start}</div>
    {onOpenCompanionPane ? <div className="flex min-w-0 flex-1 items-center justify-center">{companionPanePill}</div> : picker ? <DropdownMenu onOpenChange={(open) => { if (open) setSearch(""); }}>
      {onOpenIdentity && !identityOpensPicker ? <div className="flex min-w-0 items-center justify-center gap-1">{identityControl}<DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={identityLabel}><ChevronDownIcon aria-hidden="true" /></Button></DropdownMenuTrigger></div> : <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" aria-label={identityLabel} className="min-w-0 justify-center gap-2 px-2">{identity}<ChevronDownIcon aria-hidden="true" className="size-4 shrink-0" /></Button></DropdownMenuTrigger>}
      <DropdownMenuContent align="center" className="max-h-[min(80vh,36rem)] w-[min(22rem,calc(100vw-2rem))]">{picker}</DropdownMenuContent>
    </DropdownMenu> : <div className="flex min-w-0 items-center justify-center gap-2">{onOpenIdentity ? identityControl : identity}</div>}
    <div className={cn("ms-2 flex shrink-0 items-center justify-self-end gap-2", stacked && "min-h-10 self-start", stacked && (reserveEnd === "compact" ? "pe-16" : reserveEnd && "pe-24"))}>
      {actions}
      {onCall ? <Button variant="ghost" size="icon" aria-label={i18n._({ id: "ui.Call {name}", message: "Call {name}", values: { name } })} onClick={onCall}><CallIcon aria-hidden="true" /></Button> : null}
      {end}
    </div>
  </header>;
}
