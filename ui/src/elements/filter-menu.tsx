"use client";

import { useId } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/kit/ui/dropdown-menu";
import { Button } from "@/kit/ui/button";
import { getIcon } from "../icons";
import { i18n } from "@/kit/i18n";

/** One choice group of the menu: "Kind", "Project", "State". The first option of every group is "All" (clears it). */
export type FilterMenuGroup = { id: string; label: string; value: string | undefined; options: readonly { value: string; label: string }[] };

export type FilterMenuProps = {
  /** The accessible name and tooltip of the icon button. */
  label: string;
  groups: readonly FilterMenuGroup[];
  /** Called with the group id and the chosen value, or undefined for "All". */
  onChange: (groupId: string, value: string | undefined) => void;
  /** Label of the clearing option. Default "All". */
  allLabel?: string;
  /** Menu alignment under the icon. Default "start". */
  align?: "start" | "center" | "end";
};

const FilterIcon = getIcon("filter");
const ALL = "__all__";

/**
 * A filter icon button that opens a menu of single-choice groups. A small dot on the icon says a filter is on.
 * Groups with no options are left out. Generic: the host names the groups and owns the narrowing.
 */
export function FilterMenu({ label, groups, onChange, allLabel, align = "start" }: FilterMenuProps) {
  const shown = groups.filter((group) => group.options.length > 0);
  const active = shown.some((group) => group.value !== undefined);
  const all = allLabel ?? i18n._({ id: "ui.All", message: "All" });
  const baseId = useId();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" data-slot="filter-menu" data-active={active ? "" : undefined} aria-label={label} title={label} className="relative size-6 p-1">
          <FilterIcon aria-hidden className="size-4" />
          {active ? <span aria-hidden data-slot="filter-menu-dot" className="bg-primary absolute end-0.5 top-0.5 size-1.5 rounded-full" /> : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} density="compact">
        {shown.map((group, index) => (
          <div key={group.id} data-slot="filter-menu-group" role="group" aria-labelledby={`${baseId}-${group.id}`}>
            {index > 0 ? <DropdownMenuSeparator /> : null}
            <DropdownMenuLabel id={`${baseId}-${group.id}`}>{group.label}</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={group.value ?? ALL} onValueChange={(value) => onChange(group.id, value === ALL ? undefined : value)}>
              <DropdownMenuRadioItem value={ALL}>{all}</DropdownMenuRadioItem>
              {group.options.map((option) => <DropdownMenuRadioItem key={option.value} value={option.value}>{option.label}</DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
