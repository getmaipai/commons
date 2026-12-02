// STACK-FEATURE-TABS-01. One feature's place in the order the Stack serves features when memory is tight, with move up and move down.
// It replaces the page-wide "Which feature goes first" list: the position belongs in the feature's own Settings tab, and the neighbours
// are named so a move is never blind. Hidden when fewer than two features can be ordered.
import { Button } from "@/kit/ui/button";
import { getIcon } from "@/kit/icons";
import { i18n } from "@/kit/i18n";
import type { StackChoiceCategory } from "./StackClient";
import { Pill } from "./StackParts";
import type { Notice } from "./StackParts";
import { byPriority } from "./stackLogic";
import type { StackChoicesState } from "./useStackChoices";

const UpIcon = getIcon("arrow-up");
const DownIcon = getIcon("arrow-down");
const LockIcon = getIcon("lock");

export function StackFeaturePriority({ category, state, lock, onNotice }: { category: StackChoiceCategory; state: StackChoicesState; lock: string | null; onNotice: (notice: Notice) => void }) {
  const view = state.view;
  if (!view || category.role === null) return null;
  const rows = byPriority(view.categories.filter((c) => c.role !== null).map((c) => ({ id: c.id, role: c.role!, label: c.label, priority: c.role_priority, enabled: c.role_enabled !== false })));
  if (rows.length < 2) return null;
  const index = rows.findIndex((row) => row.id === category.id);
  if (index < 0) return null;
  const busy = [...state.busy].some((k) => k.startsWith("priority:"));
  const move = (dir: -1 | 1) => {
    void state.movePriority(category.role!, dir).then((o) => onNotice(o.ok
      ? { kind: "ok", text: dir < 0 ? i18n._({ id: "ui.{feature} moved up.", message: "{feature} moved up.", values: { feature: category.label } }) : i18n._({ id: "ui.{feature} moved down.", message: "{feature} moved down.", values: { feature: category.label } }) }
      : { kind: "error", text: o.message }));
  };
  return (
    <section aria-labelledby="feature-priority-heading" className="flex flex-col gap-2">
      <h3 id="feature-priority-heading" className="text-base font-semibold">{i18n._({ id: "ui.Priority", message: "Priority" })}</h3>
      <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.When memory is tight, features higher in the order are served first.", message: "When memory is tight, features higher in the order are served first." })}</p>
      {lock && <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><LockIcon aria-hidden="true" className="size-4" />{lock}</p>}
      <div className="flex items-center gap-2 rounded-xl px-3 py-1.5 ring-1 ring-inset ring-border">
        <span className="min-w-0 flex-1 break-words text-sm">{i18n._({ id: "ui.{position} of {total}", message: "{position} of {total}", values: { position: index + 1, total: rows.length } })}</span>
        {!rows[index]!.enabled && <Pill>{i18n._({ id: "ui.Off", message: "Off" })}</Pill>}
        <Button size="icon-sm" variant="ghost" disabled={Boolean(lock) || busy || index === 0} onClick={() => move(-1)} aria-label={i18n._({ id: "ui.Move {feature} up", message: "Move {feature} up", values: { feature: category.label } })}><UpIcon aria-hidden="true" /></Button>
        <Button size="icon-sm" variant="ghost" disabled={Boolean(lock) || busy || index === rows.length - 1} onClick={() => move(1)} aria-label={i18n._({ id: "ui.Move {feature} down", message: "Move {feature} down", values: { feature: category.label } })}><DownIcon aria-hidden="true" /></Button>
      </div>
    </section>
  );
}
