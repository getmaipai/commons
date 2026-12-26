import type { SettingsKey } from "@maipai/spec/gen/ts/settings-key.js";
import type { ResolvedSetting } from "@/kit/settings/resolvedSetting";
import { i18n } from "@/kit/i18n"

export interface MergedSetting {
  def: SettingsKey;
  resolved: ResolvedSetting;
}

export interface SettingsGroup {
  id: string;
  basic: MergedSetting[];
  advanced: MergedSetting[];
  /** docs/SETTINGS.md Rule 4: advanced keys fold into one collapsed group
   * only once there are three or more in a section; fewer show inline. */
  foldAdvanced: boolean;
}

// No `section` is populated on any real registry key yet (both entries in
// spec/settings/keys.json omit it), so `lives_in` is the only grouping
// key available today; a real `section.order`/`collapsed` sort is a real,
// separate gap for whenever a key actually declares one.
export const SECTION_TITLES: Record<string, string> = {
  get "household.system"() { return i18n._({ id: "ui.System", message: "System" }); },
  get "household.blocked_sites"() { return i18n._({ id: "ui.Blocked sites", message: "Blocked sites" }); },
  get "person.voice"() { return i18n._({ id: "ui.Voice", message: "Voice" }); },
  get "person.persona"() { return i18n._({ id: "ui.Personality", message: "Personality" }); },
  // Not the same as ModelsSection.tsx's own "AI models" heading
  // (hardware/download management, a different component entirely) -
  // this is aiKeys.ts's own chat.* override keys (model, context size,
  // flash attention, KV cache precision), already found showing its raw
  // lives_in id the same way person.persona was before this fix, live in
  // the browser (2026-09-05).
  get "household.ai"() { return i18n._({ id: "ui.AI model tuning", message: "AI model tuning" }); },
  get "household.integrations"() { return i18n._({ id: "ui.Integrations", message: "Integrations" }); },
  get "household.service_storage"() { return i18n._({ id: "ui.Storage and files", message: "Storage and files" }); },
  get "household.service_other"() { return i18n._({ id: "ui.Other services", message: "Other services" }); },
  get "household.service_mail"() { return i18n._({ id: "ui.Mail checks", message: "Mail checks" }); },
  get "household.notice"() { return i18n._({ id: "ui.What Home may notice", message: "What Home may notice" }); },
  get "household.notifications"() { return i18n._({ id: "ui.Notifications", message: "Notifications" }); },
  get "household.storage"() { return i18n._({ id: "ui.Storage", message: "Storage" }); },
  get "person.storage"() { return i18n._({ id: "ui.My storage", message: "My storage" }); },
  // reference.library_dir (SOURCE-SPEC-01) - found showing its raw
  // lives_in id before landing, the same "bare id, not household.*"
  // slip household.ai/profile.appearance already caught (2026-09-05).
  get "household.reference"() { return i18n._({ id: "ui.Reference library", message: "Reference library" }); },
  // search.safe_search (SEARCH-SAFE-01).
  get "person.search"() { return i18n._({ id: "ui.Search", message: "Search" }); },
  // chat.photo_uploads (IMG-SPEC-KEYS).
  get "person.chat"() { return i18n._({ id: "ui.Chat", message: "Chat" }); },
  // Deliberately NOT the same string as "household.notifications": a
  // design review (2026-09-05) found both sections rendering as
  // "Notifications" back to back (SettingsPage.tsx stacks a household-
  // scope and a person-scope SettingsRenderer as siblings), reading as a
  // duplicated/broken section rather than two different scopes.
  get "person.notifications"() { return i18n._({ id: "ui.My notifications", message: "My notifications" }); },
  // `ui.pinned_apps`/`ui.appearance` (uiKeys.ts) - found showing its raw
  // lives_in id ("profile.appearance") in the running app, a design
  // review, 2026-09-05, same class of bug `household.ai` above was
  // already caught for once.
  get "profile.appearance"() { return i18n._({ id: "ui.Appearance", message: "Appearance" }); },
  get "person.allowance"() { return i18n._({ id: "ui.Allowance", message: "Allowance" }); },
};

export function sectionTitle(id: string): string {
  return SECTION_TITLES[id] ?? id;
}

// docs/SETTINGS.md Rule 4: "three levels, disclosed locally, never a
// global mode." Expert is filtered out by default. A host may opt an
// expert key into a specific section when that settings area is its
// declared home; opt-in keys remain expert in the registry and display.
// `honouredBy` filters out a key declared for a different product
// entirely (docs/SETTINGS.md's registry shape: `honoured_by` names which
// product actually reads a key) - the caller's own product identifier
// (e.g. "home", "stack"), never hardcoded here: this renders for any
// product that adopts the kit, not just the one that wrote it first.
export function groupSettings(
  registry: SettingsKey[],
  values: ResolvedSetting[],
  scopeKind: "household" | "person" | "device",
  honouredBy: string,
  includeExpert = false,
): SettingsGroup[] {
  const valueByKey = new Map(values.map((v) => [v.key, v]));
  const eligible = registry.filter(
    // honoured_by's generated type is only as wide as the products the
    // spec currently names (`@maipai/spec`'s own settings-key schema) -
    // a real string comparison here, not narrowed to that union, since
    // this kit ships to products the spec may not name yet.
    (k) => k.scope === scopeKind && (k.honoured_by as string[]).includes(honouredBy) && (includeExpert || k.level !== "expert"),
  );

  const groups = new Map<string, SettingsGroup>();
  for (const def of eligible) {
    const resolved = valueByKey.get(def.key);
    // A registry key with no resolved value (a scope mismatch between
    // /registry and /?scope=, or a key added after this fetch) is
    // skipped rather than rendered with a fabricated value.
    if (!resolved) continue;
    let group = groups.get(def.lives_in);
    if (!group) {
      group = { id: def.lives_in, basic: [], advanced: [], foldAdvanced: false };
      groups.set(def.lives_in, group);
    }
    const merged: MergedSetting = { def, resolved };
    if (def.level === "advanced" || def.level === "expert") group.advanced.push(merged);
    else group.basic.push(merged);
  }
  for (const group of groups.values()) {
    group.foldAdvanced = group.advanced.length >= 3;
  }
  return [...groups.values()];
}
