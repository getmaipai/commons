"use client";

import { useMemo, useState, type ComponentProps, type KeyboardEvent, type MouseEvent } from "react";
import { MessageProvider, PartByIndexProvider } from "@assistant-ui/react";
import type { ThreadAssistantMessage } from "@assistant-ui/react";
import { cn } from "cn";
import { i18n } from "@/kit/i18n";
import { MarkdownText } from "./markdown-text";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

export type NoteSaveState = "saved" | "saving" | "unsaved" | "error";

export interface NoteEditorLabels {
  titleField?: string;
  bodyField?: string;
  save?: string;
  view?: string;
  write?: string;
  preview?: string;
  saved?: string;
  saving?: string;
  unsaved?: string;
  saveError?: string;
  conflict?: string;
  reload?: string;
  keepMine?: string;
  readOnly?: string;
  titlePlaceholder?: string;
  bodyPlaceholder?: string;
  empty?: string;
}

const LINK_PREFIX = "/note-link/";
const WIKILINK = /\[\[([^\]\n|]+)\]\]/g;

/** Turns [[Title]] into a markdown link the renderer keeps (a path starting with "/"). */
export function wikilinksToMarkdown(text: string): string {
  return text.replace(WIKILINK, (_all, raw: string) => {
    const title = raw.trim();
    return `[${title.replace(/[[\]]/g, "")}](${LINK_PREFIX}${encodeURIComponent(title)})`;
  });
}

function NotePreview({ text, empty }: { text: string; empty: string }) {
  // Same provider shape Home uses for a canvas document: the kit's MarkdownText reads a message part.
  const message = useMemo<ThreadAssistantMessage>(
    () => ({
      id: "note-preview",
      role: "assistant",
      createdAt: new Date(0),
      content: [{ type: "text", text }],
      status: { type: "complete", reason: "stop" },
      metadata: { unstable_state: null, unstable_annotations: [], unstable_data: [], steps: [], custom: {} },
    }),
    [text],
  );
  if (!text.trim()) return <p className="text-muted-foreground text-sm">{empty}</p>;
  return (
    <MessageProvider message={message} index={0}>
      <PartByIndexProvider index={0}>
        <MarkdownText preprocess={wikilinksToMarkdown} />
      </PartByIndexProvider>
    </MessageProvider>
  );
}

/**
 * A plain-markdown note editor: a title, a markdown source box with a Preview
 * toggle, a save indicator, an explicit Save (also Cmd or Ctrl+S) and a banner
 * for a note that changed somewhere else. Controlled: it never fetches or
 * saves, it only calls back. [[Title]] in the preview is a link that calls
 * `onOpenLink(title)`.
 */
export function NoteEditor({
  title,
  value,
  onTitleChange,
  onChange,
  onSave,
  saveState = "saved",
  errorMessage,
  readOnly = false,
  disabled = false,
  conflict = false,
  onReload,
  onKeepMine,
  onOpenLink,
  labels,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children" | "onChange" | "title"> & {
  title: string;
  value: string;
  onTitleChange?: ((title: string) => void) | undefined;
  onChange?: ((value: string) => void) | undefined;
  onSave?: (() => void) | undefined;
  saveState?: NoteSaveState | undefined;
  /** Plain words for a failed save: what went wrong and what to do. */
  errorMessage?: string | undefined;
  /** A read-only source: fields locked, Save hidden. */
  readOnly?: boolean | undefined;
  disabled?: boolean | undefined;
  /** The note changed somewhere else since it was opened. */
  conflict?: boolean | undefined;
  onReload?: (() => void) | undefined;
  onKeepMine?: (() => void) | undefined;
  onOpenLink?: ((title: string) => void) | undefined;
  labels?: NoteEditorLabels | undefined;
}) {
  const [previewing, setPreviewing] = useState(false);
  const t = {
    titleField: labels?.titleField ?? i18n._({ id: "ui.Note title", message: "Note title" }),
    bodyField: labels?.bodyField ?? i18n._({ id: "ui.Note text (markdown)", message: "Note text (markdown)" }),
    save: labels?.save ?? i18n._({ id: "ui.Save", message: "Save" }),
    view: labels?.view ?? i18n._({ id: "ui.Editor view", message: "Editor view" }),
    write: labels?.write ?? i18n._({ id: "ui.Write", message: "Write" }),
    preview: labels?.preview ?? i18n._({ id: "ui.Preview", message: "Preview" }),
    saved: labels?.saved ?? i18n._({ id: "ui.Saved", message: "Saved" }),
    saving: labels?.saving ?? i18n._({ id: "ui.Saving...", message: "Saving..." }),
    unsaved: labels?.unsaved ?? i18n._({ id: "ui.Unsaved changes", message: "Unsaved changes" }),
    saveError: errorMessage ?? labels?.saveError ?? i18n._({ id: "ui.Could not save this note. Check your connection, then press Save to try again.", message: "Could not save this note. Check your connection, then press Save to try again." }),
    conflict: labels?.conflict ?? i18n._({ id: "ui.This note changed somewhere else", message: "This note changed somewhere else" }),
    reload: labels?.reload ?? i18n._({ id: "ui.Reload", message: "Reload" }),
    keepMine: labels?.keepMine ?? i18n._({ id: "ui.Keep mine", message: "Keep mine" }),
    readOnly: labels?.readOnly ?? i18n._({ id: "ui.This note is read only", message: "This note is read only" }),
    titlePlaceholder: labels?.titlePlaceholder ?? i18n._({ id: "ui.Untitled note", message: "Untitled note" }),
    bodyPlaceholder: labels?.bodyPlaceholder ?? i18n._({ id: "ui.Write in markdown", message: "Write in markdown" }),
    empty: labels?.empty ?? i18n._({ id: "ui.Nothing to preview yet", message: "Nothing to preview yet" }),
  };
  const canSave = !readOnly && !disabled && saveState !== "saving";
  const status =
    saveState === "saving" ? t.saving : saveState === "unsaved" ? t.unsaved : saveState === "error" ? t.saveError : t.saved;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "s") {
      event.preventDefault();
      if (canSave) onSave?.();
    }
  };
  const onPreviewClick = (event: MouseEvent<HTMLDivElement>) => {
    const link = (event.target as HTMLElement).closest?.("a");
    const href = link?.getAttribute("href") ?? "";
    if (!href.startsWith(LINK_PREFIX)) return;
    event.preventDefault();
    onOpenLink?.(decodeURIComponent(href.slice(LINK_PREFIX.length)));
  };

  return (
    <div
      data-slot="note-editor"
      className={cn("flex w-full min-w-0 flex-col gap-3", className)}
      onKeyDown={onKeyDown}
      {...props}
    >
      {conflict && (
        <div role="alert" className="border-destructive/40 bg-destructive/5 flex flex-wrap items-center gap-2 rounded-md border p-3 text-sm">
          <span className="min-w-0 flex-1">{t.conflict}</span>
          <Button type="button" size="sm" variant="secondary" className="min-h-11" onClick={() => onReload?.()}>{t.reload}</Button>
          <Button type="button" size="sm" variant="secondary" className="min-h-11" onClick={() => onKeepMine?.()}>{t.keepMine}</Button>
        </div>
      )}
      <Input
        aria-label={t.titleField}
        placeholder={t.titlePlaceholder}
        value={title}
        readOnly={readOnly}
        disabled={disabled}
        onChange={(event) => onTitleChange?.(event.target.value)}
        className="text-lg font-semibold"
      />
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label={t.view} className="flex items-center gap-1">
          <Button type="button" size="sm" variant={previewing ? "ghost" : "secondary"} className="min-h-11" aria-pressed={!previewing} onClick={() => setPreviewing(false)}>{t.write}</Button>
          <Button type="button" size="sm" variant={previewing ? "secondary" : "ghost"} className="min-h-11" aria-pressed={previewing} onClick={() => setPreviewing(true)}>{t.preview}</Button>
        </div>
        <span role="status" data-state={saveState} className={cn("text-sm", saveState === "error" ? "text-destructive" : "text-muted-foreground")}>{status}</span>
        {readOnly ? (
          <span className="text-muted-foreground ml-auto text-sm">{t.readOnly}</span>
        ) : (
          <Button type="button" size="sm" className="ml-auto min-h-11" disabled={!canSave} onClick={() => onSave?.()}>{t.save}</Button>
        )}
      </div>
      {previewing ? (
        <div data-slot="note-preview" className="min-h-40 min-w-0 break-words" onClick={onPreviewClick}>
          <NotePreview text={value} empty={t.empty} />
        </div>
      ) : (
        <Textarea
          aria-label={t.bodyField}
          placeholder={t.bodyPlaceholder}
          value={value}
          readOnly={readOnly}
          disabled={disabled}
          onChange={(event) => onChange?.(event.target.value)}
          className="min-h-64 font-mono"
        />
      )}
    </div>
  );
}
