import { Fragment, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, request } from "@/kit/http";
import type { SettingsKey } from "@maipai/spec/gen/ts/settings-key.js";
import type { ResolvedSetting } from "@/kit/settings/resolvedSetting";
import { groupSettings, sectionTitle, type SettingsGroup, type MergedSetting } from "@/kit/settings/groupSettings";
import { AsyncState } from "@/kit/primitives/AsyncState";
import { getIcon } from "@/kit/icons";
import { Alert, AlertDescription } from "../dashboard/components/ui/alert";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../dashboard/components/ui/collapsible";
import { Empty, EmptyDescription, EmptyHeader } from "../dashboard/components/ui/empty";
import { Item, ItemContent, ItemGroup, ItemSeparator, ItemTitle } from "../dashboard/components/ui/item";
import { SettingRow, type BeforeChange, type SettingRowProps } from "./SettingRow";
import type { PersonOption } from "./PersonMultiSelect";
import type { PlaceAdapter } from "./LocationField";
import { useSettingsHeadingLevel } from "./headingLevel";
import { OptionMatrix } from "./OptionMatrix";
import type { AreaMatrix } from "./settingsAudience";
import blocklistPolicy from "@maipai/spec/search/blocklists.json";
import feedListPolicy from "@maipai/spec/news/feed-lists.json";
import { i18n } from "@/kit/i18n";

export interface MatrixRowSource { id: string; label: string; does?: string; locked_for?: readonly string[]; offered_for?: readonly string[] }
// The shared row sources a card's `matrix.rows` may name: the spec's own
// files, imported once, so a row is declared in one place.
const MATRIX_ROWS: Record<string, readonly MatrixRowSource[]> = {
  "search/blocklists": blocklistPolicy.lists,
  "news/feed-lists": feedListPolicy.lists,
};

const saveFailedMessage = () => i18n._({ id: "ui.Could not save that change.", message: "Could not save that change." });

interface SettingsRendererProps {
  scope: "household" | "person" | "device";
  /** The runtime scope string the API expects: "household",
   * "person:<id>", or "device:<id>" (lib/settings.ts's parseScope). */
  scopeValue: string;
  /** The rendering product's own identifier, matching a registry key's
   * `honoured_by` entries (e.g. "home", "stack") - a key not honoured by
   * this product is never shown, regardless of scope. */
  honouredBy: string;
  /** Case-insensitive substring match over label and help text. A group
   * with nothing matching renders nothing, and a match inside a folded
   * advanced key surfaces directly rather than hiding behind "Show N
   * advanced settings". */
  filter?: string;
  /** Render only the named `lives_in` group(s) (a second page embedding
   * just its own group, such as Storage). Omitted: every eligible group. */
  only?: readonly string[];
  /** Keep only these keys (every group), or per group in
   * `includeKeysByGroup`, which wins for a group it names. */
  includeKeys?: readonly string[];
  includeKeysByGroup?: Readonly<Record<string, readonly string[]>>;
  /** Show advanced keys without the "Show N advanced settings" fold. */
  expandAdvanced?: boolean;
  /** Include expert keys on a host-approved section. Omitted, expert keys
   * remain hidden, preserving the default settings surface. */
  includeExpert?: boolean;
  /** Replace a group's heading, by `lives_in` id. */
  titleOverrides?: Readonly<Record<string, string>>;
  /** Rows only: no heading and no card (the host supplies the frame). */
  plainRows?: boolean;
  /** Merge every shown group into one card under the first group's heading. */
  mergeGroups?: boolean;
  /** The household roster for a person multi-select; omitted, the control
   * reads `GET /api/people` itself. */
  people?: readonly PersonOption[];
  /** Runtime options for scalar selects whose spec range names
   * `options_from`, keyed by the source id. */
  optionsFrom?: Readonly<Record<string, readonly { value: string; label: string }[]>>;
  /** The host's place calls for `location` rows (see PlaceAdapter). */
  places?: PlaceAdapter;
  /** The per-key hook run before every write (see BeforeChange). */
  beforeChange?: BeforeChange;
  /** A key to scroll into view and focus once the rows have loaded (a
   * `#<key>` deep link). */
  focusKey?: string;
  /** The card title's heading level. Default: 2 inside a SettingsShell (its
   * page title is the h1), 3 on its own. */
  headingLevel?: 2 | 3;
  /** A card's tick-box grid (areas.json `matrix`). It draws first in the
   * group named by `only`, replaces that group's column keys as rows, and
   * writes the same keys the rows would. */
  matrix?: AreaMatrix;
  /** Rows for a `matrix.rows` source that has no spec file (`house/exposure`): the host supplies them at run time. Omitted, such a grid draws no rows. */
  matrixRowSources?: Record<string, readonly MatrixRowSource[]>;
  /** Extra display for single rows, by key: a summary line, a lock reason
   * (control disabled) and one extra button. Data and handlers from the host;
   * additive, absent means unchanged. */
  rowExtras?: Readonly<Record<string, Pick<SettingRowProps, "note" | "lockedReason" | "action">>>;
}

// The registry never varies by which renderer is asking, so every instance
// shares one query: `staleTime: Infinity` since it is generated at build
// time (spec/settings/keys.json) and never changes while a household looks
// at the page.
const REGISTRY_QUERY_KEY = ["settings-registry"];
const ChevronDown = getIcon("chevron-down");

/** docs/SETTINGS.md's generic renderer, pointed at a scope: one card per
 * registry group (`lives_in`), one `SettingRow` per key, separated by
 * inset dividers, with a folded "Show N advanced settings" row once a
 * group has three or more advanced keys. Built from the shipped kit parts
 * only (Item, ItemGroup card, Switch, Select, Input, Button, Collapsible,
 * Alert, Empty). */
export function SettingsRenderer({
  scope,
  scopeValue,
  honouredBy,
  filter,
  only,
  includeKeys,
  includeKeysByGroup,
  expandAdvanced = false,
  includeExpert = false,
  titleOverrides = {},
  plainRows = false,
  mergeGroups = false,
  people,
  optionsFrom,
  places,
  beforeChange,
  focusKey,
  headingLevel,
  matrix,
  matrixRowSources,
  rowExtras,
}: SettingsRendererProps) {
  const Heading = `h${useSettingsHeadingLevel(headingLevel)}` as "h2" | "h3";
  const queryClient = useQueryClient();
  // A person-scope render is always the viewer's own settings, so the id in
  // `person:<id>` is the viewer: dropped from a person multi-select.
  const selfPersonId = scope === "person" ? scopeValue.slice("person:".length) : undefined;
  const registryQuery = useQuery<SettingsKey[]>({
    queryKey: REGISTRY_QUERY_KEY,
    queryFn: () => request<SettingsKey[]>("/api/settings/registry"),
    staleTime: Infinity,
  });
  const valuesQuery = useQuery<ResolvedSetting[]>({
    queryKey: ["settings-values", scopeValue],
    queryFn: () => request<ResolvedSetting[]>(`/api/settings?scope=${encodeURIComponent(scopeValue)}`),
  });

  const [writeError, setWriteError] = useState<string | null>(null);
  // The rejected-save message per key: drawn beside that row only (CHAT-12).
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const setFieldError = (key: string, message: string | null) =>
    setFieldErrors((prev) => {
      if (message === null) {
        if (!(key in prev)) return prev;
        const rest = { ...prev };
        delete rest[key];
        return rest;
      }
      return { ...prev, [key]: message };
    });
  const [writeSaved, setWriteSaved] = useState(false);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState<Record<string, boolean>>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const focusedRef = useRef<string | null>(null);

  function replaceValue(next: ResolvedSetting) {
    queryClient.setQueryData<ResolvedSetting[]>(["settings-values", scopeValue], (prev) =>
      (prev ?? []).map((v) => (v.key === next.key ? next : v)),
    );
  }

  // Returns whether the write actually landed so the row can revert a
  // rejected draft (resolved.value never changes on failure).
  async function handleChange(key: string, value: unknown, inline = false): Promise<boolean> {
    setPendingKey(key);
    setWriteError(null);
    setFieldError(key, null);
    setWriteSaved(false);
    try {
      const updated = await request<ResolvedSetting>("/api/settings", {
        method: "PUT",
        body: JSON.stringify({ scope: scopeValue, key, value }),
      });
      replaceValue(updated);
      setWriteSaved(true);
      return true;
    } catch (e) {
      const message = e instanceof ApiError ? e.message : saveFailedMessage();
      if (inline) setFieldError(key, message);
      else setWriteError(message);
      return false;
    } finally {
      setPendingKey(null);
    }
  }

  async function handleReset(key: string) {
    setPendingKey(key);
    setWriteError(null);
    setFieldError(key, null);
    setWriteSaved(false);
    try {
      const restored = await request<ResolvedSetting>("/api/settings/reset", {
        method: "POST",
        body: JSON.stringify({ scope: scopeValue, key }),
      });
      replaceValue(restored);
      setWriteSaved(true);
    } catch (e) {
      setFieldError(key, e instanceof ApiError ? e.message : i18n._({ id: "ui.Could not reset that setting.", message: "Could not reset that setting." }));
    } finally {
      setPendingKey(null);
    }
  }

  const error = registryQuery.isError || valuesQuery.isError;
  const data =
    registryQuery.data && valuesQuery.data ? { registry: registryQuery.data, values: valuesQuery.data } : undefined;

  // A `#<key>` deep link: once the rows exist, scroll to the key's row and
  // focus its first control, once per key.
  useEffect(() => {
    if (!focusKey || !data || focusedRef.current === focusKey) return;
    const row = rootRef.current?.querySelector<HTMLElement>(`[data-setting-key="${CSS.escape(focusKey)}"]`);
    if (!row) return;
    focusedRef.current = focusKey;
    row.scrollIntoView?.({ block: "center" });
    row.querySelector<HTMLElement>("input, button, [role=switch], [role=combobox]")?.focus();
  });

  function renderRow(s: MergedSetting) {
    return (
      <SettingRow
        key={s.def.key}
        setting={s}
        onChange={(v) => handleChange(s.def.key, v, true)}
        error={fieldErrors[s.def.key]}
        onEdit={() => setFieldError(s.def.key, null)}
        onReset={() => handleReset(s.def.key)}
        disabled={pendingKey === s.def.key}
        selfPersonId={selfPersonId}
        people={people}
        optionsFrom={optionsFrom}
        places={places}
        beforeChange={beforeChange}
        {...rowExtras?.[s.def.key]}
      />
    );
  }

  function renderMatrix(m: AreaMatrix, valueRows: ResolvedSetting[]) {
    const source = MATRIX_ROWS[m.rows] ?? matrixRowSources?.[m.rows] ?? [];
    const columns = m.columns.map((c) => {
      const v = valueRows.find((r) => r.key === c.key)?.value;
      return {
        key: c.key,
        label: c.label,
        value: Array.isArray(v) ? (v as string[]) : [],
        locked: source.filter((r) => r.locked_for?.includes(c.band)).map((r) => r.id),
        unavailable: source.filter((r) => r.offered_for && !r.offered_for.includes(c.band)).map((r) => r.id),
      };
    });
    return (
      <OptionMatrix
        rowsLabel={m.rows_label ?? i18n._({ id: "ui.Kind of site", message: "Kind of site" })}
        rows={source}
        columns={columns}
        lockedNote={m.locked_note}
        unavailableNote={m.unavailable_note}
        disabled={pendingKey !== null}
        onToggle={async (columnKey, rowId, checked) => {
          const current = columns.find((c) => c.key === columnKey)?.value ?? [];
          const next = checked ? [...current.filter((id) => id !== rowId), rowId] : current.filter((id) => id !== rowId);
          const ok = await handleChange(columnKey, next);
          if (!ok) setWriteError((prev) => (prev && prev !== saveFailedMessage() ? prev : m.save_error));
        }}
      />
    );
  }

  function renderRows(rows: MergedSetting[]) {
    return rows.map((s, i) => (
      <Fragment key={s.def.key}>
        {i > 0 ? <ItemSeparator variant="inset" /> : null}
        {renderRow(s)}
      </Fragment>
    ));
  }

  return (
    <div ref={rootRef} className="flex flex-col gap-4">
      {writeError ? (
        <Alert variant="destructive">
          <AlertDescription>{writeError}</AlertDescription>
        </Alert>
      ) : null}
      {/* The line's 20 px are always in the layout, so "Saved." appearing never moves a row. */}
      <div data-slot="settings-saved" className="h-5 text-sm leading-5">
        {writeSaved ? <p role="status">{i18n._({ id: "ui.Saved.", message: "Saved." })}</p> : null}
      </div>
      <AsyncState
        data={data}
        error={error}
        isFetching={registryQuery.isFetching || valuesQuery.isFetching}
        onRetry={() => {
          // Only the query that actually failed (the registry succeeds
          // once and never needs retrying again).
          if (registryQuery.isError) registryQuery.refetch();
          if (valuesQuery.isError) valuesQuery.refetch();
        }}
        errorMessage={i18n._({ id: "ui.Could not load settings.", message: "Could not load settings." })}
        loadingLabel={i18n._({ id: "ui.Loading settings", message: "Loading settings" })}
      >
        {({ registry, values }) => {
          const needle = filter?.trim().toLowerCase();
          const matches = (s: MergedSetting) =>
            !needle || s.def.label.toLowerCase().includes(needle) || (s.def.help?.toLowerCase().includes(needle) ?? false);
          const allGroups: SettingsGroup[] = groupSettings(registry, values, scope, honouredBy, includeExpert);
          let groups = (only ? allGroups.filter((g) => only.includes(g.id)) : allGroups)
            .map((group) => {
              const keys = includeKeysByGroup?.[group.id] ?? includeKeys;
              const keep = (s: MergedSetting) => (!keys || keys.includes(s.def.key)) && matches(s);
              return { ...group, basic: group.basic.filter(keep), advanced: group.advanced.filter(keep) };
            })
            .map((group) => {
              if (!matrix || only?.[0] !== group.id) return group;
              const hidden = new Set(matrix.columns.map((c) => c.key));
              return { ...group, basic: group.basic.filter((s) => !hidden.has(s.def.key)), advanced: group.advanced.filter((s) => !hidden.has(s.def.key)) };
            })
            .filter((g) => g.basic.length + g.advanced.length > 0 || (matrix !== undefined && only?.[0] === g.id && !needle));
          if (mergeGroups && groups.length > 1) {
            const first = groups[0]!;
            groups = [
              {
                ...first,
                basic: groups.flatMap((g) => g.basic),
                advanced: groups.flatMap((g) => g.advanced),
                foldAdvanced: false,
              },
            ];
          }
          if (groups.length === 0) {
            return (
              <Empty>
                <EmptyHeader>
                  <EmptyDescription>{needle ? i18n._({ id: "ui.No settings match that search.", message: "No settings match that search." }) : i18n._({ id: "ui.No settings yet.", message: "No settings yet." })}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            );
          }
          return (
            <div className="flex flex-col gap-14">
              {groups.map((group) => {
                const folded = group.foldAdvanced && !expandAdvanced && !needle;
                // A `#<key>` deep link to a folded advanced key opens its fold.
                const open = Boolean(advancedOpen[group.id]) || (focusKey !== undefined && group.advanced.some((a) => a.def.key === focusKey));
                const showMatrix = matrix !== undefined && only?.[0] === group.id && !needle;
                const card = (
                  <ItemGroup variant={plainRows ? undefined : "card"}>
                    {showMatrix ? renderMatrix(matrix, values) : null}
                    {showMatrix && group.basic.length > 0 ? <ItemSeparator variant="inset" /> : null}
                    {renderRows(group.basic)}
                    {group.advanced.length > 0 ? (
                      folded ? (
                        <Collapsible open={open} onOpenChange={(next) => setAdvancedOpen((prev) => ({ ...prev, [group.id]: next }))}>
                          {group.basic.length > 0 ? <ItemSeparator variant="inset" /> : null}
                          <CollapsibleTrigger
                            render={<Item size="setting" render={<button type="button" />} className="w-full cursor-pointer text-left" />}
                          >
                            <ItemContent>
                              <ItemTitle className="text-muted-foreground">
                                {open ? i18n._({ id: "ui.Hide {count} advanced settings", message: "Hide {count} advanced settings", values: { count: group.advanced.length } }) : i18n._({ id: "ui.Show {count} advanced settings", message: "Show {count} advanced settings", values: { count: group.advanced.length } })}
                              </ItemTitle>
                            </ItemContent>
                            <ChevronDown aria-hidden className={`size-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <ItemSeparator variant="inset" />
                            {renderRows(group.advanced)}
                          </CollapsibleContent>
                        </Collapsible>
                      ) : (
                        <>
                          {group.basic.length > 0 ? <ItemSeparator variant="inset" /> : null}
                          {renderRows(group.advanced)}
                        </>
                      )
                    ) : null}
                  </ItemGroup>
                );
                return (
                  // A11Y-DEBT-01: a settings group is a named group, not a page region: as a <section> it repeated the name of the pane around it
                  // ("Household" twice) and failed landmark-unique.
                  <div key={group.id} id={`settings-${group.id}`} role="group" aria-label={titleOverrides[group.id] ?? sectionTitle(group.id)} className="flex flex-col gap-3">
                    {plainRows ? null : (
                      <Heading className="text-section font-semibold">
                        {titleOverrides[group.id] ?? sectionTitle(group.id)}
                      </Heading>
                    )}
                    {card}
                  </div>
                );
              })}
            </div>
          );
        }}
      </AsyncState>
    </div>
  );
}
