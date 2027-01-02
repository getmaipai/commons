// Cross-file conformance for a package app (APP-KIND-01): the rules JSON Schema
// cannot say about `contributes.pages[]`, `contributes.data[]` and the page
// documents they name. The generated manifest model and ui/schema.json check each
// shape; this checks how they fit together. Returns plain-language violations,
// an empty array when the app conforms. The hub runs it when a package is
// loaded, so a bad page is refused then, never at request time.

export interface AppPageEntry { id: string; label?: string; nav?: boolean; kind?: string; module: string; icon?: string; keywords?: string[]; pinned_by_default?: boolean; pin_order?: number; min_role?: string }
export interface AppDataEntry { id: string; surface?: string; rows?: string; inputs?: Record<string, unknown>; refresh_s?: number }
export interface AppSidebarRows { bind: unknown; item_key_field?: string; item_label_field?: string; item_media_field?: string; only_followed?: boolean; open: unknown; manage?: { label: string; open: unknown } }
export interface AppSidebarGroup { id: string; title?: string; mode?: string; pages?: string[]; rows?: AppSidebarRows }
export interface AppSidebar { search?: unknown; groups: AppSidebarGroup[] }
export interface AppHeaderButton { label: string; icon?: string; open: unknown }
export interface AppHeader { search?: { label?: string }; modes?: { id: string; label: string; icon?: string; page: string }[]; actions?: { primary?: AppHeaderButton; more?: AppHeaderButton[] } }
export interface AppWidgetEntry { id: string; data?: string }
export interface AppContributes { pages?: AppPageEntry[]; data?: AppDataEntry[]; widgets?: AppWidgetEntry[]; sidebar?: AppSidebar; header?: AppHeader }

/** The node types a package page may use. Anything that reads another route
 * (card_grid, widget_card, ...) or mounts a host component
 * (message_thread, settings_editor) is refused: a package page draws only its
 * own data, through the package nodes and the layout nodes. MEDIA-POLISH-01: a
 * split_view is a layout node; its children are checked like any other. */
export const PACKAGE_PAGE_NODE_TYPES: readonly string[] = ["page", "section", "empty_state", "progress", "answer_blocks", "picker", "search", "detail_pane", "tabs", "list", "media_shelf", "episode_list", "billboard", "player", "reader", "split_view", "creation_header", "channel_header", "prompt_bar", "quick_tiles", "top_result", "category_tiles", "track_rows", "result_feed", "studio", "clip_feed", "image_editor", "storyboard_player", "action_bar", "form", "proposal_card", "voice_line", "media_stage", "job_progress", "clip_compare", "agent_thread", "code_changes", "terminal_log"];

/** The role ladder, highest first; a page's `min_role` may only sit at or above the package's. */
export const ROLE_LADDER: readonly string[] = ["owner", "admin", "adult", "teen", "child", "guest"];

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);

function checkAction(action: unknown, packageId: string, where: string, out: string[], allowPlay = false): void {
  if (!isObject(action)) return;
  const navigate = action.navigate;
  if (isObject(navigate) && typeof navigate.to === "string") {
    const base = `/apps/${packageId}`;
    const settings = `/settings/${packageId}`;
    const inside = (root: string) => navigate.to === root || (navigate.to as string).startsWith(`${root}/`);
    if (!inside(base) && !inside(settings)) out.push(`${where}: navigate.to "${navigate.to}" must stay under ${base} (or ${settings}, the app's own settings)`);
  }
  const share = action.share;
  if (isObject(share) && typeof share.to === "string") {
    const base = `/apps/${packageId}`;
    const path = share.to.split(/[?#]/)[0]!;
    if (path !== base && !path.startsWith(`${base}/`)) out.push(`${where}: share.to "${share.to}" must stay under ${base}`);
  }
  const call = action.call;
  if (isObject(call) && typeof call.target === "string" && !call.target.startsWith(`/api/plugins/${packageId}/`)) {
    out.push(`${where}: call.target "${call.target}" must stay under /api/plugins/${packageId}/`);
  }
  if (isObject(call) && isObject(call.then)) checkAction(call.then, packageId, `${where} then`, out);
  if (isObject(action.confirm)) checkAction(action.confirm.on_confirm, packageId, where, out, allowPlay);
  if (action.play !== undefined && !allowPlay) out.push(`${where}: the play action is not available on a package page`);
}

function checkBinding(bind: unknown, where: string, data: Map<string, AppDataEntry>, want: "blocks" | "rows" | "list", out: string[]): void {
  if (!isObject(bind)) { out.push(`${where}: needs a bind`); return; }
  if (bind.source !== "package") { out.push(`${where}: bind.source must be "package", not "${String(bind.source)}"`); return; }
  const path = typeof bind.path === "string" ? bind.path : "";
  const entry = data.get(path);
  if (!entry) { out.push(`${where}: bind.path "${path}" is not a contributes.data id of this package`); return; }
  if (want === "rows" && entry.rows === undefined) out.push(`${where}: data "${path}" returns blocks, not rows; a picker needs a data entry with "rows"`);
  if (want === "blocks" && entry.rows !== undefined) out.push(`${where}: data "${path}" returns rows, not blocks; an answer_blocks node needs a recipe data entry`);
  if (want === "list" && entry.rows !== "list") out.push(`${where}: data "${path}" must be a "rows": "list" entry (the package's own row route)`);
}

/** A field that names a picture must be a field path, never an address (a page never loads another site's picture). */
function checkFieldPath(value: unknown, where: string, field: string, out: string[]): void {
  if (typeof value === "string" && /^[a-z]+:|\/\//i.test(value)) out.push(`${where}: ${field} must be a field path, not an address`);
}

function walk(node: unknown, packageId: string, data: Map<string, AppDataEntry>, where: string, out: string[]): void {
  if (!isObject(node)) { out.push(`${where}: a node must be an object`); return; }
  const type = String(node.type);
  if (!PACKAGE_PAGE_NODE_TYPES.includes(type)) { out.push(`${where}: node type "${type}" is not allowed on a package page`); return; }
  if (type === "answer_blocks") {
    checkBinding(node.bind, `${where} answer_blocks`, data, "blocks", out);
    // NEWS-00: the actions map is the one place a package page may use `play` (Listen: the hub's own speech route).
    if (isObject(node.actions)) for (const [role, action] of Object.entries(node.actions)) checkAction(action, packageId, `${where} answer_blocks.actions.${role}`, out, role === "listen");
    // WEATHER-FIX-01: a stated-reason button may go to the app's own screens only.
    if (isObject(node.states)) for (const [reason, notice] of Object.entries(node.states)) {
      if (isObject(notice) && Array.isArray(notice.actions)) for (const action of notice.actions) checkAction(action, packageId, `${where} answer_blocks.states.${reason}`, out);
    }
  }
  if (type === "list") {
    checkBinding(node.bind, `${where} list`, data, "rows", out);
    if (isObject(node.row_action)) checkAction(node.row_action.action, packageId, `${where} list.row_action`, out);
    if (isObject(node.row_toggle)) checkAction(node.row_toggle.action, packageId, `${where} list.row_toggle`, out);
    if (typeof node.item_media_field === "string" && /^[a-z]+:|\/\//i.test(node.item_media_field)) out.push(`${where} list: item_media_field must be a field path, not an address`);
  }
  // A form is a typed call, like the prompt bar: its submit stays inside the package.
  if (type === "form") checkAction(node.on_submit, packageId, `${where} form.on_submit`, out);
  if (type === "channel_header") {
    checkBinding(node.bind, `${where} channel_header`, data, "list", out);
    if (isObject(node.action)) checkAction(node.action.action, packageId, `${where} channel_header.action`, out);
    if (Array.isArray(node.buttons)) for (const button of node.buttons) if (isObject(button)) checkAction(button.action, packageId, `${where} channel_header.buttons`, out);
  }
  if (type === "player" && isObject(node.channel)) checkAction(node.channel.open, packageId, `${where} player.channel.open`, out, true);
  if (type === "creation_header") {
    checkBinding(node.bind, `${where} creation_header`, data, "list", out);
    if (node.candidates_bind !== undefined) checkBinding(node.candidates_bind, `${where} creation_header.candidates_bind`, data, "list", out);
    if (isObject(node.share_change)) {
      for (const key of ["add", "remove", "make_private"]) checkAction(node.share_change[key], packageId, `${where} creation_header.share_change.${key}`, out);
    }
    // VIDEO-STUDIO-03: the studio header's two end-side actions.
    if (node.variant === "studio") {
      for (const key of ["primary", "secondary"]) if (isObject(node[key])) checkAction(node[key].action, packageId, `${where} creation_header.${key}.action`, out);
    }
  }
  // MEDIA-PLAYER-01: the media nodes draw the package's own rows, and are the places a package page may hand an item to
  // the host's player (`play`): a shelf tile, a billboard button, the player's next item.
  if (type === "media_shelf") {
    checkBinding(node.bind, `${where} media_shelf`, data, "list", out);
    checkAction(node.on_select, packageId, `${where} media_shelf.on_select`, out, true);
    if (Array.isArray(node.row_actions)) node.row_actions.forEach((button, i) => isObject(button) && checkAction(button.action, packageId, `${where} media_shelf.row_actions[${i}]`, out, true));
    if (isObject(node.see_all)) checkAction(node.see_all.action, packageId, `${where} media_shelf.see_all`, out);
    checkFieldPath(node.item_media_field, `${where} media_shelf`, "item_media_field", out);
    checkAction(node.on_play, packageId, `${where} media_shelf.on_play`, out, true);
    // VIDEO-UI-05: the favorite heart's call stays in the package; its field and the day field are paths.
    if (isObject(node.favorite)) {
      checkAction(node.favorite.action, packageId, `${where} media_shelf.favorite`, out);
      checkFieldPath(node.favorite.field, `${where} media_shelf`, "favorite.field", out);
    }
    checkFieldPath(node.group_by_field, `${where} media_shelf`, "group_by_field", out);
    // VIDEO-UI-14: a looping tile needs the path of the clip it loops.
    checkFieldPath(node.item_loop_field, `${where} media_shelf`, "item_loop_field", out);
    if (node.media_loop === true && typeof node.item_loop_field !== "string") out.push(`${where} media_shelf: media_loop needs item_loop_field (the path of the clip to loop)`);
    // ADULT-LOCK-01: the locked and making flags are paths.
    checkFieldPath(node.locked_field, `${where} media_shelf`, "locked_field", out);
    checkFieldPath(node.making_field, `${where} media_shelf`, "making_field", out);
  }
  if (type === "episode_list") {
    checkBinding(node.bind, `${where} episode_list`, data, "list", out);
    checkAction(node.on_select, packageId, `${where} episode_list.on_select`, out, true);
    checkAction(node.on_play, packageId, `${where} episode_list.on_play`, out, true);
    for (const field of ["item_key_field", "item_title_field", "item_meta_field", "item_summary_field", "item_media_field", "item_duration_field", "item_progress_field", "item_badge_field", "item_marks_field", "group_field", "locked_field", "making_field"]) checkFieldPath(node[field], `${where} episode_list`, field, out);
    if (isObject(node.on_mark)) for (const [id, action] of Object.entries(node.on_mark)) checkAction(action, packageId, `${where} episode_list.on_mark.${id}`, out, true);
    if (Array.isArray(node.menu)) node.menu.forEach((item, i) => { if (isObject(item)) { checkAction(item.action, packageId, `${where} episode_list.menu[${i}]`, out, true); checkFieldPath(item.condition_field, `${where} episode_list.menu[${i}]`, "condition_field", out); } });
  }
  if (type === "job_progress") {
    checkBinding(node.bind, `${where} job_progress`, data, "list", out);
    if (isObject(node.item_fields)) for (const [name, value] of Object.entries(node.item_fields)) checkFieldPath(value, `${where} job_progress.item_fields`, name, out);
    checkFieldPath(node.overall_eta_seconds, `${where} job_progress`, "overall_eta_seconds", out);
    checkAction(node.cancel, packageId, `${where} job_progress.cancel`, out);
    // failure_actions contains runtime row action objects supplied by the server; their targets cannot be checked statically.
  }
  // CODE-SPEC-01: the Code app's nodes draw the package's own session data; every action stays under the package.
  if (type === "agent_thread") {
    if (!isObject(node.bind) || node.bind.source !== "package") out.push(`${where} agent_thread: bind.source must be "package"`);
    else if (!data.has(String(node.bind.path))) out.push(`${where} agent_thread: bind.path "${String(node.bind.path)}" is not a contributes.data id of this package`);
    for (const key of ["send", "stop", "approve"]) checkAction(node[key], packageId, `${where} agent_thread.${key}`, out);
  }
  if (type === "code_changes") {
    checkBinding(node.bind, `${where} code_changes`, data, "list", out);
    if (isObject(node.item_fields)) for (const [name, value] of Object.entries(node.item_fields)) checkFieldPath(value, `${where} code_changes.item_fields`, name, out);
    checkFieldPath(node.compare_label, `${where} code_changes`, "compare_label", out);
    checkAction(node.on_line_comment, packageId, `${where} code_changes.on_line_comment`, out);
  }
  if (type === "terminal_log") {
    checkBinding(node.bind, `${where} terminal_log`, data, "list", out);
    if (isObject(node.item_fields)) for (const [name, value] of Object.entries(node.item_fields)) checkFieldPath(value, `${where} terminal_log.item_fields`, name, out);
  }
  if (type === "clip_compare") {
    for (const side of ["before", "after"] as const) if (isObject(node[side])) {
      checkFieldPath(node[side].src, `${where} clip_compare.${side}`, "src", out);
      checkFieldPath(node[side].poster, `${where} clip_compare.${side}`, "poster", out);
    }
  }
  // MUSIC-KIT-01: the music page blocks draw the package's own rows; selecting and playing may hand an item to the host.
  if (type === "quick_tiles" || type === "top_result" || type === "category_tiles" || type === "track_rows") {
    checkBinding(node.bind, `${where} ${type}`, data, "list", out);
    checkAction(node.on_select, packageId, `${where} ${type}.on_select`, out, true);
    checkAction(node.on_play, packageId, `${where} ${type}.on_play`, out, true);
    checkFieldPath(node.item_media_field, `${where} ${type}`, "item_media_field", out);
    if (type === "track_rows" && Array.isArray(node.row_actions)) node.row_actions.forEach((button, i) => isObject(button) && checkAction(button.action, packageId, `${where} track_rows.row_actions[${i}]`, out, true));
  }
  // VIDEO-UI-04: the result feed binds the package's own rows; every handler and action stays under the package, and the
  // running-job record it re-reads is another data entry of the same package. Filter state keys must be distinct.
  if (type === "result_feed") {
    checkBinding(node.bind, `${where} result_feed`, data, "list", out);
    if (isObject(node.fields)) for (const [name, value] of Object.entries(node.fields)) checkFieldPath(value, `${where} result_feed.fields`, name, out);
    if (isObject(node.handlers)) for (const [key, handler] of Object.entries(node.handlers)) checkAction(handler, packageId, `${where} result_feed.handlers.${key}`, out);
    if (Array.isArray(node.actions)) node.actions.forEach((b, i) => isObject(b) && checkAction(b.action, packageId, `${where} result_feed.actions[${i}]`, out));
    if (isObject(node.poll_while) && isObject(node.poll_while.record)) {
      const path = String(node.poll_while.record.path);
      if (!data.has(path)) out.push(`${where} result_feed.poll_while.record: path "${path}" is not a contributes.data id of this package`);
    }
    if (Array.isArray(node.filters)) {
      const seen = new Set<string>();
      for (const f of node.filters) if (isObject(f)) { const key = String(f.state); if (seen.has(key)) out.push(`${where} result_feed: filter state key "${key}" is used twice`); seen.add(key); }
    }
  }
  // VIDEO-STUDIO-04 and -05: the studio binds one of the package's own clip rows; its handlers and make_more actions stay under the
  // package, and the export job it re-reads is another data entry of the same package.
  if (type === "studio") {
    checkBinding(node.bind, `${where} studio`, data, "list", out);
    if (isObject(node.fields)) for (const [name, value] of Object.entries(node.fields)) checkFieldPath(value, `${where} studio.fields`, name, out);
    if (isObject(node.handlers)) for (const [key, handler] of Object.entries(node.handlers)) checkAction(handler, packageId, `${where} studio.handlers.${key}`, out);
    if (Array.isArray(node.make_more)) node.make_more.forEach((b, i) => isObject(b) && checkAction(b.action, packageId, `${where} studio.make_more[${i}]`, out));
    if (isObject(node.export_result)) {
      const result = node.export_result;
      checkBinding(result.bind, `${where} studio.export_result`, data, "list", out);
      if (isObject(result.fields)) for (const [name, value] of Object.entries(result.fields)) checkFieldPath(value, `${where} studio.export_result.fields`, name, out);
      if (isObject(result.handlers)) for (const [key, handler] of Object.entries(result.handlers)) checkAction(handler, packageId, `${where} studio.export_result.handlers.${key}`, out);
      if (Array.isArray(result.actions)) result.actions.forEach((b, i) => isObject(b) && checkAction(b.action, packageId, `${where} studio.export_result.actions[${i}]`, out));
      if (isObject(result.poll_while) && isObject(result.poll_while.record)) {
        const path = String(result.poll_while.record.path);
        if (!data.has(path)) out.push(`${where} studio.export_result.poll_while.record: path "${path}" is not a contributes.data id of this package`);
      }
    }
  }
  // IMG-STUDIO-01: the picture editor binds one of the package's own picture rows; its handlers, operations list and Close stay under the package.
  if (type === "image_editor") {
    checkBinding(node.bind, `${where} image_editor`, data, "list", out);
    if (isObject(node.fields)) for (const [name, value] of Object.entries(node.fields)) checkFieldPath(value, `${where} image_editor.fields`, name, out);
    if (isObject(node.operations)) checkBinding(node.operations.bind, `${where} image_editor.operations`, data, "list", out);
    if (isObject(node.handlers)) for (const [key, handler] of Object.entries(node.handlers)) checkAction(handler, packageId, `${where} image_editor.handlers.${key}`, out);
    checkAction(node.on_close, packageId, `${where} image_editor.on_close`, out);
  }
  // CLIPS-FEED-01: the clip feed binds the package's own clip rows; its field paths are paths, and its rail actions and Close stay under the package.
  if (type === "clip_feed") {
    checkBinding(node.bind, `${where} clip_feed`, data, "list", out);
    if (isObject(node.item_fields)) for (const [name, value] of Object.entries(node.item_fields)) checkFieldPath(value, `${where} clip_feed.item_fields`, name, out);
    if (isObject(node.actions)) for (const [key, handler] of Object.entries(node.actions)) checkAction(handler, packageId, `${where} clip_feed.actions.${key}`, out);
    checkAction(node.on_close, packageId, `${where} clip_feed.on_close`, out);
  }
  // UI-BLOCKS-01: the five new blocks bind the package's own rows. Every field is a field path (a picture or a voice file is never an
  // address), and every action stays under the package. A media_stage's children are page nodes and are checked like any other.
  if (type === "storyboard_player") {
    checkBinding(node.bind, `${where} storyboard_player`, data, "list", out);
    if (isObject(node.item_fields)) for (const [name, value] of Object.entries(node.item_fields)) checkFieldPath(value, `${where} storyboard_player.item_fields`, name, out);
    checkFieldPath(node.bed, `${where} storyboard_player`, "bed", out);
    checkAction(node.on_select, packageId, `${where} storyboard_player.on_select`, out);
  }
  if (type === "action_bar") {
    if (node.bind !== undefined) checkBinding(node.bind, `${where} action_bar`, data, "list", out);
    for (const key of ["primary", "secondary"]) if (isObject(node[key])) checkAction(node[key].action, packageId, `${where} action_bar.${key}.action`, out);
  }
  if (type === "proposal_card") {
    checkBinding(node.bind, `${where} proposal_card`, data, "list", out);
    if (isObject(node.pictures)) {
      checkBinding(node.pictures.bind, `${where} proposal_card.pictures`, data, "list", out);
      if (isObject(node.pictures.item_fields)) for (const [name, value] of Object.entries(node.pictures.item_fields)) checkFieldPath(value, `${where} proposal_card.pictures.item_fields`, name, out);
    }
    for (const key of ["approve", "change", "discard"]) if (isObject(node[key])) checkAction(node[key].action, packageId, `${where} proposal_card.${key}.action`, out);
  }
  if (type === "voice_line") {
    checkBinding(node.bind, `${where} voice_line`, data, "list", out);
    for (const key of ["speaker_picture", "audio", "wave"]) checkFieldPath(node[key], `${where} voice_line`, key, out);
    if (isObject(node.actions)) for (const [key, button] of Object.entries(node.actions)) if (isObject(button)) checkAction(button.action, packageId, `${where} voice_line.actions.${key}.action`, out);
  }
  if (type === "media_stage") {
    checkBinding(node.bind, `${where} media_stage`, data, "list", out);
    if (isObject(node.media)) for (const [name, value] of Object.entries(node.media)) checkFieldPath(value, `${where} media_stage.media`, name, out);
    for (const key of ["pills", "waiting_actions", "error_actions"]) {
      const buttons = node[key];
      if (Array.isArray(buttons)) buttons.forEach((button, i) => isObject(button) && checkAction(button.action, packageId, `${where} media_stage.${key}[${i}].action`, out));
    }
  }
  if (type === "billboard") {
    checkBinding(node.bind, `${where} billboard`, data, "list", out);
    if (isObject(node.primary)) checkAction(node.primary.action, packageId, `${where} billboard.primary`, out, true);
    if (Array.isArray(node.secondary)) node.secondary.forEach((b, i) => isObject(b) && checkAction(b.action, packageId, `${where} billboard.secondary[${i}]`, out, true));
    checkFieldPath(node.item_art_field, `${where} billboard`, "item_art_field", out);
  }
  if (type === "player") {
    checkBinding(node.bind, `${where} player`, data, "list", out);
    if (node.skip_ranges !== undefined) checkBinding(node.skip_ranges, `${where} player.skip_ranges`, data, "list", out);
    if (node.skip_bar !== undefined) checkBinding(node.skip_bar, `${where} player.skip_bar`, data, "list", out);
    if (isObject(node.skip_actions)) for (const [name, action] of Object.entries(node.skip_actions)) checkAction(action, packageId, `${where} player.skip_actions.${name}`, out);
    checkAction(node.on_progress, packageId, `${where} player.on_progress`, out);
    checkAction(node.on_next, packageId, `${where} player.on_next`, out, true);
    if (Array.isArray(node.actions)) node.actions.forEach((b, i) => isObject(b) && checkAction(b.action, packageId, `${where} player.actions[${i}]`, out));
  }
  if (type === "reader") {
    checkBinding(node.bind, `${where} reader`, data, "list", out);
    checkAction(node.on_locator, packageId, `${where} reader.on_locator`, out);
    checkAction(node.on_close, packageId, `${where} reader.on_close`, out);
    if (isObject(node.fields)) for (const [name, value] of Object.entries(node.fields)) checkFieldPath(value, `${where} reader.fields`, name, out);
  }
  if (type === "search") {
    if (node.recents !== undefined) checkBinding(node.recents, `${where} search.recents`, data, "rows", out);
    checkAction(node.submit, packageId, `${where} search.submit`, out);
    checkAction(node.clear_recents, packageId, `${where} search.clear_recents`, out);
  }
  // VIDEO-CREATE-01: the prompt bar's one action is the page's own call; chip and prompt state keys must be distinct.
  if (type === "prompt_bar") {
    checkAction(node.submit, packageId, `${where} prompt_bar.submit`, out);
    const keys = [typeof node.prompt_state === "string" ? node.prompt_state : "prompt"];
    if (Array.isArray(node.chips)) for (const chip of node.chips) if (isObject(chip)) keys.push(String(chip.state));
    if (isObject(node.tier)) keys.push(String(node.tier.state));
    if (Array.isArray(node.references)) for (const ref of node.references) if (isObject(ref)) keys.push(String(ref.state));
    const seen = new Set<string>();
    for (const key of keys) { if (seen.has(key)) out.push(`${where} prompt_bar: state key "${key}" is used twice`); seen.add(key); }
    // VIDEO-UI-03: at most one in-field reference, and only a picture-like one; submit_detail names a key the bar owns.
    if (Array.isArray(node.references)) {
      const inField = node.references.filter((ref) => isObject(ref) && (ref.placement === "in_field" || ref.placement === "tile"));
      if (inField.length > 1) out.push(`${where} prompt_bar: only one reference may have placement "in_field" or "tile"`);
      for (const ref of inField) if (isObject(ref) && (ref.kind === "audio" || ref.kind === "video")) out.push(`${where} prompt_bar: reference "${String(ref.state)}" is ${String(ref.kind)}; only a picture, character or place can sit in the field`);
    }
    // STYLES-04: the suggestion list is one of this package's own row data entries.
    if (node.style_suggest !== undefined) checkBinding(isObject(node.style_suggest) ? node.style_suggest.rows : undefined, `${where} prompt_bar.style_suggest.rows`, data, "rows", out);
    if (isObject(node.submit_detail) && !keys.includes(String(node.submit_detail.state))) out.push(`${where} prompt_bar: submit_detail.state "${String(node.submit_detail.state)}" is not a chip or tier state of this bar`);
  }
  if (type === "picker" && node.bind !== undefined) checkBinding(node.bind, `${where} picker`, data, "rows", out);
  if (isObject(node.empty_state)) checkAction(node.empty_state.action, packageId, where, out);
  if (type === "empty_state") checkAction(node.action, packageId, where, out);
  if (type === "tabs" && Array.isArray(node.tabs)) {
    const seen = new Set<string>();
    node.tabs.forEach((tab: unknown, i: number) => {
      if (!isObject(tab)) { out.push(`${where}/tabs[${i}]: a tab must be an object`); return; }
      const id = String(tab.id);
      if (seen.has(id)) out.push(`${where}/tabs[${i}]: tab id "${id}" is declared twice`);
      seen.add(id);
      if (Array.isArray(tab.body)) tab.body.forEach((kid, j) => walk(kid, packageId, data, `${where}/tabs[${i}]/body[${j}]`, out));
    });
  }
  // VIDEO-STUDIO-02 (K1b): a page draws as the plain page or as the studio pane; any other word would silently draw as the plain page.
  if (type === "page" && node.surface !== undefined && node.surface !== "page" && node.surface !== "studio") out.push(`${where} page: surface "${String(node.surface)}" is not "page" or "studio"`);
  const kids = type === "page" ? node.body : type === "section" ? node.children : type === "detail_pane" ? node.body : type === "media_stage" ? node.children : undefined;
  if (Array.isArray(kids)) kids.forEach((kid, i) => walk(kid, packageId, data, `${where}/${type}[${i}]`, out));
  if (type === "split_view") {
    for (const part of ["main", "aside"] as const) {
      const list = node[part];
      if (Array.isArray(list)) list.forEach((kid, i) => walk(kid, packageId, data, `${where}/split_view.${part}[${i}]`, out));
    }
    // VIDEO-UI-03: a panel prompt_bar draws its own dock and sheet on a phone, so the phone aside sheet is not combined with it.
    if (node.aside_sheet === "phone" && Array.isArray(node.aside) && node.aside.some((kid) => isObject(kid) && kid.type === "prompt_bar" && kid.placement === "panel")) out.push(`${where}/split_view: aside_sheet "phone" is not combined with a prompt_bar of placement "panel"`);
    if (node.list !== undefined) walk(node.list, packageId, data, `${where}/split_view.list`, out);
    if (node.detail !== undefined) walk(node.detail, packageId, data, `${where}/split_view.detail`, out);
  }
}

/** The page id a `navigate.to` inside this app opens ("index" for the app root), or undefined for any other address. */
function appPageOf(packageId: string, to: unknown): string | undefined {
  if (typeof to !== "string") return undefined;
  const base = `/apps/${packageId}`;
  if (to === base) return "index";
  return to.startsWith(`${base}/`) ? (to.slice(base.length + 1).split("/")[0] ?? "") : undefined;
}

/** NEWS-SIDEBAR-01: the sidebar's references must land on this package. Its search is the page `search` node and its rows and
 * actions are the page `package_binding` and `action`, so they run through the same checks a page's do (`walk`,
 * `checkBinding`, `checkAction`); on top, every `navigate` target names a page this package declares, every `{field}`
 * placeholder names a field the group declares, and a picture field is a field path, never an address. */
function checkSidebar(packageId: string, sidebar: AppSidebar, pageIds: Set<string>, data: Map<string, AppDataEntry>, out: string[]): void {
  const where = "contributes.sidebar";
  const page = (id: string, at: string): void => { if (!pageIds.has(id)) out.push(`${where}: ${at} names page "${id}", which this package does not declare`); };
  const target = (action: unknown, at: string, fields: ReadonlySet<string> | null): void => {
    checkAction(action, packageId, `${where}: ${at}`, out);
    if (!isObject(action) || !isObject(action.navigate)) return;
    const opens = appPageOf(packageId, action.navigate.to);
    if (opens !== undefined) page(opens, at);
    if (fields && isObject(action.navigate.state)) {
      for (const value of Object.values(action.navigate.state)) {
        if (typeof value !== "string") continue;
        for (const match of value.matchAll(/\{([^}]+)\}/g)) if (!fields.has(match[1]!)) out.push(`${where}: ${at} placeholder {${match[1]}} names a field the group does not declare`);
      }
    }
  };
  if (sidebar.search !== undefined) {
    if (!isObject(sidebar.search) || sidebar.search.type !== "search") out.push(`${where}: search must be a search node`);
    else walk(sidebar.search, packageId, data, `${where} search`, out);
    target(isObject(sidebar.search) ? sidebar.search.submit : undefined, "search.submit", null);
  }
  const seen = new Set<string>();
  for (const group of sidebar.groups) {
    const at = `group "${group.id}"`;
    if (seen.has(group.id)) out.push(`${where}: ${at} is declared twice`);
    seen.add(group.id);
    if ((group.pages === undefined) === (group.rows === undefined)) out.push(`${where}: ${at} needs exactly one of pages and rows`);
    for (const id of group.pages ?? []) page(id, at);
    const rows = group.rows;
    if (!rows) continue;
    checkBinding(rows.bind, `${where}: ${at} rows`, data, "list", out);
    const fields = new Set([rows.item_key_field ?? "key", rows.item_label_field ?? "label", ...(rows.item_media_field ? [rows.item_media_field] : [])]);
    target(rows.open, `${at} open`, fields);
    if (rows.manage) target(rows.manage.open, `${at} manage`, fields);
    checkFieldPath(rows.item_media_field, `${where}: ${at}`, "rows.item_media_field", out);
  }
}

/** MEDIA-HEADER-01: the header row's references must land on this package. The search trigger opens the sidebar's search, so it
 * needs one; a mode lands on a page this package declares and has an id once; a sidebar group's `mode` names a declared mode; a
 * button's action goes through the same `checkAction` a page's does and a `navigate` stays inside the app on a declared page. */
function checkHeader(packageId: string, header: AppHeader, sidebar: AppSidebar | undefined, pageIds: Set<string>, out: string[]): void {
  const where = "contributes.header";
  const page = (id: string, at: string): void => { if (!pageIds.has(id)) out.push(`${where}: ${at} names page "${id}", which this package does not declare`); };
  if (header.search && sidebar?.search === undefined) out.push(`${where}: search needs contributes.sidebar.search, which supplies the search it opens`);
  const modes = new Set<string>();
  for (const mode of header.modes ?? []) {
    if (modes.has(mode.id)) out.push(`${where}: mode "${mode.id}" is declared twice`);
    modes.add(mode.id);
    page(mode.page, `mode "${mode.id}"`);
  }
  for (const group of sidebar?.groups ?? []) {
    if (group.mode === undefined) continue;
    if (modes.size === 0) out.push(`${where}: sidebar group "${group.id}" names mode "${group.mode}", but the header declares no modes`);
    else if (!modes.has(group.mode)) out.push(`${where}: sidebar group "${group.id}" names mode "${group.mode}", which the header does not declare`);
  }
  const button = (item: AppHeaderButton, at: string): void => {
    checkAction(item.open, packageId, `${where}: ${at}`, out);
    const opens = isObject(item.open) && isObject(item.open.navigate) ? appPageOf(packageId, item.open.navigate.to) : undefined;
    if (opens !== undefined) page(opens, at);
  };
  if (header.actions?.primary) button(header.actions.primary, "primary action");
  (header.actions?.more ?? []).forEach((item, index) => button(item, `more action ${index + 1}`));
}

/** `loadPage(module)` returns the parsed `pages/<module>.json`, or undefined when the file is missing. `packageMinRole` is the manifest's own `min_role`; with it a page that lowers the floor is reported. */
export function checkAppPackage(packageId: string, contributes: AppContributes | undefined, loadPage: (module: string) => unknown, packageMinRole?: string): string[] {
  const out: string[] = [];
  const pages = contributes?.pages ?? [];
  const dataList = contributes?.data ?? [];
  const widgets = contributes?.widgets ?? [];
  if (pages.length === 0) {
    if (dataList.length > 0) out.push("contributes.data is declared but the package has no pages");
    const data = new Map(dataList.map((entry) => [entry.id, entry]));
    for (const widget of widgets) {
      if (widget.data !== undefined && !data.has(widget.data)) out.push(`widget "${widget.id}": data id "${widget.data}" is not a contributes.data id of this package`);
    }
    if (contributes?.header) checkHeader(packageId, contributes.header, contributes.sidebar, new Set(), out);
    return out;
  }
  const ids = new Set<string>();
  for (const page of pages) {
    if (ids.has(page.id)) out.push(`page id "${page.id}" is declared twice`);
    ids.add(page.id);
    if (page.min_role !== undefined && packageMinRole !== undefined && ROLE_LADDER.includes(packageMinRole) && ROLE_LADDER.indexOf(page.min_role) > ROLE_LADDER.indexOf(packageMinRole)) {
      out.push(`page "${page.id}": min_role "${page.min_role}" is below the package's "${packageMinRole}"; a page may only raise the floor`);
    }
    if (page.kind !== undefined && page.kind !== "schema") out.push(`page "${page.id}": kind "${page.kind}" is refused; only "schema" pages are allowed`);
  }
  if (!ids.has("index")) out.push('an app needs one page with id "index"');
  const data = new Map<string, AppDataEntry>();
  for (const entry of dataList) {
    if (data.has(entry.id)) out.push(`data id "${entry.id}" is declared twice`);
    data.set(entry.id, entry);
    if (entry.rows === "places" && entry.surface === undefined) out.push(`data "${entry.id}": rows needs a surface`);
  }
  for (const widget of widgets) {
    if (widget.data !== undefined && !data.has(widget.data)) out.push(`widget "${widget.id}": data id "${widget.data}" is not a contributes.data id of this package`);
  }
  if (contributes?.sidebar) checkSidebar(packageId, contributes.sidebar, ids, data, out);
  if (contributes?.header) checkHeader(packageId, contributes.header, contributes.sidebar, ids, out);
  for (const page of pages) {
    const doc = loadPage(page.module);
    const where = `pages/${page.module}.json`;
    if (doc === undefined) { out.push(`${where} is missing (page "${page.id}")`); continue; }
    if (!isObject(doc) || doc.type !== "page") { out.push(`${where} must be a page document`); continue; }
    walk(doc, packageId, data, where, out);
  }
  return out;
}
