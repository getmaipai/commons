"use client";

import { i18n, kitLocaleTag } from "@/kit/i18n"
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog";
import { Skeleton } from "./ui/skeleton";
import { SafeImage } from "../primitives/SafeImage";
import { cn } from "cn";
import {
  AuiIf,
  ThreadListItemMorePrimitive,
  ThreadListItemPrimitive,
  ThreadListPrimitive,
  useAui,
  useAuiState,
} from "@assistant-ui/react";
import { ProjectMark } from "./project-mark";
import { getIcon } from "../icons";
import { ActivityGlyph } from "./activity-glyph";
import { formatRelative } from "../relativeTime";
import { hitArea, HIT_PACKED } from "../utils";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./ui/collapsible";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import {
  ArchiveIcon,
  ArrowLeftIcon,
  ChevronRightIcon,
  FolderIcon,
  FolderInputIcon,
  FolderMinusIcon,
  Loader2Icon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  PlusIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  TrashIcon,
} from "lucide-react";
import {
  createContext,
  forwardRef,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type DragEvent,
  type FC,
  type KeyboardEvent,
} from "react";

export type ThreadListLabels = {
  newChat?: string;
  searchChats?: string;
  /** Menu item on an unpinned row (only when `pinnable`). Default "Pin". */
  pin?: string;
  /** Menu item on a pinned row (only when `pinnable`). Default "Unpin". */
  unpin?: string;
  /** Group header above the day groups (only when `pinnable`). Default "Pinned". */
  pinned?: string;
  showMore?: string;
  showLess?: string;
  /** Heading of the group of rows that wait on the person (only with `rows`). Default "Needs you". */
  needsYou?: string;
};

type ThreadListPinConfig = {
  pinnable: boolean;
  pin: string;
  unpin: string;
  pinned: string;
};

const defaultPinConfig = (): ThreadListPinConfig => ({
  pinnable: false,
  pin: i18n._({ id: "ui.Pin", message: "Pin" }),
  unpin: i18n._({ id: "ui.Unpin", message: "Unpin" }),
  pinned: i18n._({ id: "ui.Pinned", message: "Pinned" }),
});

const ThreadListPinContext = createContext<ThreadListPinConfig | null>(null);

/** Words the projects mode shows; every one has an English default. */
export type ThreadListProjectLabels = {
  /** Section label above the projects. Default "Projects". */
  projects?: string;
  /** The section label's "+" and the create field. Default "New project". */
  newProject?: string;
  /** Placeholder in the create and rename fields. Default "Project name". */
  projectName?: string;
  /** Chat row menu item that lists the projects. Default "Move to project". */
  moveTo?: string;
  /** Chat row menu item for a chat in a project. Default "Remove from project". */
  removeFromProject?: string;
  /** Back from the project list to the chat menu. Default "Back". */
  back?: string;
  /** Project row menu item. Default "New chat in project". */
  newChatInProject?: string;
  /** Project row menu items. Defaults "Rename" and "Delete". */
  rename?: string;
  delete?: string;
  /** Inline delete confirmation. Default "Delete this project? Its chats stay." */
  confirmDelete?: string;
  /** Cancel in the inline confirmation. Default "Cancel". */
  cancel?: string;
  /** Shown under a project with more than six chats. Defaults "Show more" and "Show less". */
  showMore?: string;
  showLess?: string;
  /** Shown inside an open project with no chats. Default "No chats". */
  empty?: string;
  /** Accessible name of a project row's menu button. Default "Project options". */
  projectOptions?: string;
  /** Menu item that opens the project's settings (needs `onEdit`). Default "Edit project". */
  editProject?: string;
  /** Header button that browses every project (needs `onSeeAll`). Default "Browse all projects". */
  seeAll?: string;
  /** Create button in the new project dialog. Default "Create". */
  create?: string;
  /** Menu items when a host passes `onPin`. Defaults "Pin project" and "Unpin project". */
  pinProject?: string;
  unpinProject?: string;
  /** Accessible name of the chevron that folds a project's chats (with `onOpen`). Default "Show or hide chats". */
  toggleChats?: string;
};

/** One project in the list. `icon` and `color` are the spec's names (see
 * `ProjectMark`); absent, the row is the plain folder it always was. */
export type ThreadListProjectFolder = {
  id: string;
  name: string;
  icon?: string | undefined;
  color?: string | undefined;
  /** A pinned project lists first, under Pinned. */
  pinned?: boolean | undefined;
};

/**
 * Opt-in projects mode (CHAT-PROJECT-01). A host passes the person's
 * projects; a chat whose custom metadata carries `folder_id` naming one of
 * them leaves the day groups and lists under its project instead. Moving a
 * chat calls the thread list's own `updateCustom` with the new `folder_id`
 * (null to take it out), the same channel pinning uses. Creating, renaming,
 * deleting and starting a chat in a project are the host's callbacks.
 */
export type ThreadListProjects = {
  folders: ReadonlyArray<ThreadListProjectFolder>;
  /** Make, rename and delete projects. Default false. */
  canManage?: boolean;
  /** Move chats in and out (menu and drag). Default true. */
  canMove?: boolean;
  onCreate?: (name: string) => void | Promise<void>;
  /** The host opens its own full new-project form: + calls this at once and the kit's name-only dialog stays shut. */
  onNew?: () => void;
  onRename?: (id: string, name: string) => void | Promise<void>;
  onDelete?: (id: string) => void | Promise<void>;
  onNewChat?: (id: string) => void;
  /** The project's name opens its page; the chevron still folds the row. */
  onOpen?: (id: string) => void;
  /** Each project row starts open (its chats show without a click); the row still folds. Default false. */
  defaultOpen?: boolean;
  /** Adds "Edit project" to the row menu (the host opens its settings). */
  onEdit?: (id: string) => void;
  /** Adds Pin / Unpin project to the row menu. */
  onPin?: (id: string, pinned: boolean) => void;
  /** Adds a "Browse all projects" icon button to the section header. */
  onSeeAll?: () => void;
  /** Opt into the project-page chat row presentation; absent keeps current rows unchanged. */
  rowVariant?: "page";
  /** Page-row details keyed by thread id. Missing fields are omitted. */
  pageRows?: Readonly<Record<string, ThreadListPageRow>>;
  labels?: ThreadListProjectLabels;
};

export type ThreadListPageRow = {
  preview?: string | null;
  date?: string | null;
  projectIcon?: { icon?: string; color?: string };
};

const projectLabelDefaults = (): Required<ThreadListProjectLabels> => ({
  projects: i18n._({ id: "ui.Projects", message: "Projects" }),
  newProject: i18n._({ id: "ui.New project", message: "New project" }),
  projectName: i18n._({ id: "ui.Project name", message: "Project name" }),
  moveTo: i18n._({ id: "ui.Move to project", message: "Move to project" }),
  removeFromProject: i18n._({ id: "ui.Remove from project", message: "Remove from project" }),
  back: i18n._({ id: "ui.Back", message: "Back" }),
  newChatInProject: i18n._({ id: "ui.New chat in project", message: "New chat in project" }),
  rename: i18n._({ id: "ui.Rename", message: "Rename" }),
  delete: i18n._({ id: "ui.Delete", message: "Delete" }),
  confirmDelete: i18n._({ id: "ui.Delete this project? Its chats stay.", message: "Delete this project? Its chats stay." }),
  cancel: i18n._({ id: "ui.Cancel", message: "Cancel" }),
  showMore: i18n._({ id: "ui.Show more", message: "Show more" }),
  showLess: i18n._({ id: "ui.Show less", message: "Show less" }),
  empty: i18n._({ id: "ui.No chats", message: "No chats" }),
  projectOptions: i18n._({ id: "ui.Project options", message: "Project options" }),
  editProject: i18n._({ id: "ui.Edit project", message: "Edit project" }),
  seeAll: i18n._({ id: "ui.Browse all projects", message: "Browse all projects" }),
  create: i18n._({ id: "ui.Create", message: "Create" }),
  pinProject: i18n._({ id: "ui.Pin project", message: "Pin project" }),
  unpinProject: i18n._({ id: "ui.Unpin project", message: "Unpin project" }),
  toggleChats: i18n._({ id: "ui.Show or hide chats", message: "Show or hide chats" }),
});

type ResolvedProjects = Omit<ThreadListProjects, "labels"> & {
  labels: Required<ThreadListProjectLabels>;
  canManage: boolean;
  canMove: boolean;
};

const ThreadListProjectsContext = createContext<ResolvedProjects | null>(null);
export type ThreadListDensity = "default" | "compact";
const ThreadListDensityContext = createContext<ThreadListDensity>("default");
export type ThreadListItemStatus = { label: string; tone?: "neutral" | "working" | "needs_you" | "done" | "failed" };
const ThreadListItemStatusContext = createContext<Readonly<Record<string, ThreadListItemStatus>> | undefined>(undefined);
export type ThreadListSection = { label: string; icon: string; order: number };
/** What a host knows about one row beyond its title: `icon` is a kit icon name for the kind of the last activity, `line` the second line
 * (where and what now, or the last thing said), `running` swaps the icon for the activity glyph, `badge` marks needs-you, failed or done (finished) on the icon,
 * `attention` lifts the row into the "Needs you" group and `waited` is the time it has waited. */
export type ThreadListRowInfo = { icon: string; line?: string; running?: boolean; badge?: "needs_you" | "failed" | "done"; attention?: boolean; waited?: string; kindLabel?: string;
  /** The thread id of the row this one is a sub-session of: it draws indented right under that row and never in a group of its own (unless searching). */
  parentId?: string;
  /** The sessions working under this one: how many, and whether one is running now. Hidden at zero. */
  helpers?: { count: number; running: boolean };
  /** A labeled section the row is listed under instead of its day group; sections draw in `order`, after Needs you and Pinned. */
  section?: ThreadListSection;
  /** The companion who spoke: its own picture (small) before the second line; `initial` stands in only when it has no picture. */
  lineAvatar?: { src?: string | undefined; initial: string } };
const ThreadListRowInfoContext = createContext<Readonly<Record<string, ThreadListRowInfo>> | undefined>(undefined);

/** Reads the project id a host keeps in a thread's custom metadata. */
export const threadFolderId = (custom: Record<string, unknown> | undefined): string | null =>
  typeof custom?.folder_id === "string" ? custom.folder_id : null;

/** A chat shows under its project only when that project is listed, the
 * list is not being searched, and (with pinning) the chat is not pinned:
 * a chat appears in exactly one place, and Pinned wins. */
const PROJECT_PREVIEW_COUNT = 5;
/** Projects listed before the section's own Show more row. */
const PROJECT_LIST_PREVIEW_COUNT = 8;
const THREAD_DRAG_TYPE = "application/x-maipai-thread";

const menuContentClass =
  "bg-popover text-popover-foreground data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:animate-out data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 min-w-48 overflow-hidden rounded-xl border p-1.5";
const menuItemClass =
  "hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm outline-none select-none";
const destructiveItemClass =
  "text-destructive hover:bg-destructive/10 hover:text-destructive focus:bg-destructive/10 focus:text-destructive flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm outline-none select-none";

const resolvePinConfig = (
  pinnable: boolean | undefined,
  labels: ThreadListLabels | undefined,
): ThreadListPinConfig => ({
  pinnable: pinnable ?? false,
  pin: labels?.pin ?? defaultPinConfig().pin,
  unpin: labels?.unpin ?? defaultPinConfig().unpin,
  pinned: labels?.pinned ?? defaultPinConfig().pinned,
});

/** Reads the `pinned` flag a host keeps in a thread's custom metadata. */
export const isThreadPinned = (
  custom: Record<string, unknown> | undefined,
): boolean => custom?.pinned === true;

export const ThreadList: FC<{ labels?: ThreadListLabels; pinnable?: boolean; groupLimit?: number }> = ({
  labels,
  pinnable,
  groupLimit,
}) => {
  const [search, setSearch] = useState("");
  const hasThreads = useAuiState((s) => s.threads.threadIds.length > 0);
  const newChatLabel = labels?.newChat ?? i18n._({ id: "ui.New chat", message: "New chat" });
  const searchChatsLabel = labels?.searchChats ?? i18n._({ id: "ui.Search chats", message: "Search chats" });

  return (
    <ThreadListRoot>
      <ThreadListNew label={newChatLabel} />
      {hasThreads && (
        <ThreadListSearch value={search} onValueChange={setSearch} label={searchChatsLabel} />
      )}
      <ThreadListItems
        searchQuery={hasThreads ? search : ""}
        pinnable={pinnable}
        labels={labels}
        groupLimit={groupLimit}
      />
    </ThreadListRoot>
  );
};

export const ThreadListSearch = forwardRef<
  HTMLInputElement,
  Omit<ComponentPropsWithoutRef<typeof Input>, "value" | "onChange"> & {
    value: string;
    onValueChange: (value: string) => void;
    label?: string;
    density?: ThreadListDensity;
  }
>(({ className, value, onValueChange, label = i18n._({ id: "ui.Search chats", message: "Search chats" }), density = "default", ...props }, ref) => {
  return (
    <div data-slot="aui_thread-list-search" data-density={density} className={cn("relative px-0.5", density === "compact" ? "py-0" : "py-1")}>
      <SearchIcon
        data-slot="aui_thread-list-search-icon"
        className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
      />
      <Input
        ref={ref}
        type="search"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        aria-label={label}
        placeholder={label}
        className={cn(density === "compact" ? "h-9 rounded-lg border-0 bg-muted px-2.5 ps-8 text-sm shadow-none" : "h-8 ps-8 text-sm", className)}
        {...props}
      />
    </div>
  );
});

ThreadListSearch.displayName = "ThreadListSearch";

export const ThreadListRoot: FC<
  ComponentPropsWithoutRef<typeof ThreadListPrimitive.Root> & { density?: ThreadListDensity; tourId?: string }
> = ({ className, density = "default", tourId, ...props }) => {
  return (
    <ThreadListPrimitive.Root
      data-slot="aui_thread-list-root"
      data-density={density}
      data-tour={tourId}
      className={cn("flex flex-col", density === "compact" ? "gap-0" : "gap-0.5", className)}
      {...props}
    />
  );
};

export const ThreadListItems: FC<
  ComponentPropsWithoutRef<"div"> & {
    searchQuery?: string;
    /** Adds Pin / Unpin to each row menu, a pinned indicator and a Pinned group. */
    pinnable?: boolean;
    labels?: ThreadListLabels;
    /** Opt-in projects mode; see ThreadListProjects. */
    projects?: ThreadListProjects;
    /** Compact chat-column density. Unset preserves the standard list. */
    density?: ThreadListDensity;
    /** Maximum rows per date group before an expandable Show more row. */
    groupLimit?: number;
    /** Optional workspace status labels keyed by thread id. */
    statuses?: Readonly<Record<string, ThreadListItemStatus>>;
    /** Two-line rows with a kind icon and a "Needs you" group, keyed by thread id. */
    rows?: Readonly<Record<string, ThreadListRowInfo>>;
    /** Only these thread ids are listed (a host filter); unset lists every thread. */
    visibleIds?: ReadonlySet<string> | null;
  }
> = ({ className, searchQuery = "", pinnable, labels, projects, density = "default", groupLimit, statuses, rows, visibleIds, ...props }) => {
  const { pin: pinLabel, unpin: unpinLabel, pinned: pinnedLabel } = labels ?? {};
  const lang = kitLocaleTag();
  const pin = useMemo(
    () =>
      resolvePinConfig(pinnable, {
        pin: pinLabel,
        unpin: unpinLabel,
        pinned: pinnedLabel,
      }),
    [pinnable, pinLabel, unpinLabel, pinnedLabel, lang],
  );
  const resolvedProjects = useMemo<ResolvedProjects | null>(
    () =>
      projects
        ? {
            ...projects,
            canManage: projects.canManage ?? false,
            canMove: projects.canMove ?? true,
            labels: { ...projectLabelDefaults(), ...projects.labels },
          }
        : null,
    [projects, lang],
  );
  return (
    <ThreadListDensityContext.Provider value={density}>
    <ThreadListItemStatusContext.Provider value={statuses}>
    <ThreadListRowInfoContext.Provider value={rows}>
    <ThreadListPinContext.Provider value={pin}>
      <ThreadListProjectsContext.Provider value={resolvedProjects}>
      <div
        data-slot="aui_thread-list-items"
        data-density={density}
        className={cn("flex flex-col", density === "compact" ? "gap-0" : "gap-0.5", className)}
        {...props}
      >
        <AuiIf condition={(s) => s.threads.isLoading}>
          <ThreadListSkeleton />
        </AuiIf>
        <AuiIf condition={(s) => !s.threads.isLoading}>
              <ThreadListItemGroups searchQuery={searchQuery} groupLimit={groupLimit} labels={labels} visibleIds={visibleIds ?? null} />
        </AuiIf>
      </div>
      </ThreadListProjectsContext.Provider>
    </ThreadListPinContext.Provider>
    </ThreadListRowInfoContext.Provider>
    </ThreadListItemStatusContext.Provider>
    </ThreadListDensityContext.Provider>
  );
};

const DAY_IN_MS = 86_400_000;

/** Local midnight of `now`, in ms: the `startOfToday` `dateGroupLabel` takes. */
export const startOfLocalDay = (now: Date): number =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

/** The one definition of the day buckets (Today, Yesterday, Earlier).
 * `startOfToday` is local midnight in ms. A missing date counts as Today. */
export const dateGroupLabel = (
  date: Date | undefined,
  startOfToday: number,
): string => {
  if (!date || date.getTime() >= startOfToday) return i18n._({ id: "ui.Today", message: "Today" });
  if (date.getTime() >= startOfToday - DAY_IN_MS) return i18n._({ id: "ui.Yesterday", message: "Yesterday" });
  return i18n._({ id: "ui.Earlier", message: "Earlier" });
};

export type ThreadListGroup = { label: string; indices: number[]; icon?: string | undefined };

/**
 * Filters the thread list by title and buckets the matches by last activity
 * (Today, Yesterday, Earlier). `groups` is null when no thread carries a
 * date, in which case `filteredIndices` keeps the runtime order. With
 * `options.pinnable`, rows whose custom metadata has `pinned: true` lead in
 * a group labelled `options.pinnedLabel` (default "Pinned") instead of
 * landing in a day group.
 */
export const useThreadListGroups = (
  searchQuery = "",
  options: { pinnable?: boolean; pinnedLabel?: string; folderIds?: ReadonlySet<string> | null; attentionIds?: ReadonlySet<string> | null; attentionLabel?: string; nestedIds?: ReadonlySet<string> | null; visibleIds?: ReadonlySet<string> | null; sections?: ReadonlyMap<string, ThreadListSection> | null } = {},
) => {
  const sections = options.sections ?? null;
  const attentionIds = options.attentionIds ?? null;
  const attentionLabel = options.attentionLabel ?? "";
  const nestedIds = options.nestedIds ?? null;
  const visibleIds = options.visibleIds ?? null;
  const pinnable = options.pinnable ?? false;
  const folderIds = options.folderIds ?? null;
  const pinnedLabel = options.pinnedLabel ?? defaultPinConfig().pinned;
  const threadIds = useAuiState((s) => s.threads.threadIds);
  const threadItems = useAuiState((s) => s.threads.threadItems);

  const query = searchQuery.trim().toLowerCase();
  const lang = kitLocaleTag();

  return useMemo(() => {
    const itemsById = new Map(threadItems.map((item) => [item.id, item]));
    const dates = threadIds.map((id) => itemsById.get(id)?.lastMessageAt);
    const filteredIndices = threadIds
      .map((id, index) => ({ id, index }))
      .filter(({ id }) => visibleIds === null || visibleIds.has(id))
      .filter(
        ({ id }) =>
          !query ||
          (itemsById.get(id)?.title || i18n._({ id: "ui.New Chat", message: "New Chat" }))
            .toLowerCase()
            .includes(query),
      )
      .map(({ index }) => index);
    // Projects mode, not searching: a chat in a listed project goes under
    // that project (unless pinned, when Pinned wins), never in a day group.
    const byFolder = new Map<string, number[]>();
    const nested = (index: number) => !query && nestedIds !== null && nestedIds.has(threadIds[index] ?? "");
    const inFolder = (index: number): string | null => {
      if (!folderIds || query) return null;
      const custom = itemsById.get(threadIds[index] ?? "")?.custom;
      if (pinnable && isThreadPinned(custom)) return null;
      const folderId = threadFolderId(custom);
      return folderId && folderIds.has(folderId) ? folderId : null;
    };
    const timeOf = (index: number) => dates[index]?.getTime() ?? Number.MAX_SAFE_INTEGER;
    if (folderIds && !query) {
      for (const index of [...filteredIndices].sort((a, b) => timeOf(b) - timeOf(a))) {
        if (attentionIds?.has(threadIds[index] ?? "") || nested(index)) continue;
        const folderId = inFolder(index);
        if (folderId) byFolder.set(folderId, [...(byFolder.get(folderId) ?? []), index]);
      }
    }
    const attentionIndices = attentionIds ? filteredIndices.filter((index) => !nested(index) && attentionIds.has(threadIds[index] ?? "")) : [];
    const isAttention = (index: number) => attentionIndices.includes(index);
    const looseIndices = filteredIndices.filter((index) => !nested(index) && !isAttention(index) && inFolder(index) === null);
    const sectionOf = (index: number) => sections?.get(threadIds[index] ?? "");
    if (attentionIndices.length === 0 && !looseIndices.some((index) => dates[index] || sectionOf(index))) {
      return { threadIds, filteredIndices, groups: null, looseIndices, byFolder };
    }

    const startOfToday = startOfLocalDay(new Date());
    const sorted = [...looseIndices].sort((a, b) => timeOf(b) - timeOf(a));

    const result: ThreadListGroup[] = [];
    if (attentionIndices.length > 0) {
      result.push({ label: attentionLabel, indices: [...attentionIndices].sort((a, b) => timeOf(a) - timeOf(b)) });
    }
    if (pinnable) {
      const pinned = sorted.filter((index) =>
        isThreadPinned(itemsById.get(threadIds[index] ?? "")?.custom),
      );
      if (pinned.length > 0) {
        result.push({ label: pinnedLabel, indices: pinned });
      }
    }
    for (const index of sorted) {
      if (
        pinnable &&
        isThreadPinned(itemsById.get(threadIds[index] ?? "")?.custom)
      ) {
        continue;
      }
      if (sectionOf(index)) continue;
      const label = dateGroupLabel(dates[index], startOfToday);
      const lastGroup = result[result.length - 1];
      if (lastGroup?.label === label) {
        lastGroup.indices.push(index);
      } else {
        result.push({ label, indices: [index] });
      }
    }
    const bySection = new Map<string, { section: ThreadListSection; indices: number[] }>();
    for (const index of sorted) {
      const section = sectionOf(index);
      if (!section || (pinnable && isThreadPinned(itemsById.get(threadIds[index] ?? "")?.custom))) continue;
      const entry = bySection.get(section.label) ?? { section, indices: [] };
      entry.indices.push(index);
      bySection.set(section.label, entry);
    }
    for (const { section, indices } of [...bySection.values()].sort((a, b) => a.section.order - b.section.order)) {
      result.push({ label: section.label, icon: section.icon, indices });
    }
    return { threadIds, filteredIndices, groups: result, looseIndices, byFolder };
  }, [threadIds, threadItems, query, pinnable, pinnedLabel, folderIds, attentionIds, attentionLabel, nestedIds, visibleIds, sections, lang]);
};

const SectionIcon: FC<{ name: string }> = ({ name }) => {
  const Icon = getIcon(name);
  return <Icon aria-hidden className="me-1.5 inline size-3 align-[-0.125em]" strokeWidth={1.5} />;
};

/** Each state has its own shape, so it does not rest on color alone. */
const ROW_BADGES = {
  needs_you: { icon: "circle-alert", color: "var(--status-attention-ink)" },
  failed: { icon: "x", color: "var(--status-error)" },
  done: { icon: "check", color: "var(--status-ok)" },
} as const;

const RowBadge: FC<{ badge: keyof typeof ROW_BADGES }> = ({ badge }) => {
  const Icon = getIcon(ROW_BADGES[badge].icon);
  // "Needs you" and "Failed" are already said in words by the group heading and line two; a finished row has no such words.
  return <>
    <span aria-hidden data-slot="aui_thread-list-item-badge" data-badge={badge} className="absolute -end-1 -top-1 flex size-2.5 items-center justify-center rounded-full bg-[var(--sidebar,var(--background))]" style={{ color: ROW_BADGES[badge].color }}><Icon className="size-2.5" strokeWidth={2.5} /></span>
    {badge === "done" ? <span className="sr-only">{i18n._({ id: "ui.Done", message: "Done" })}</span> : null}
  </>;
};

/** Two overlapping diamonds and the count, with a dot while one runs; the words are for screen readers. */
const RowHelpers: FC<{ count: number; running: boolean }> = ({ count, running }) => {
  const Icon = getIcon("diamond");
  const words = count === 1 ? i18n._({ id: "ui.1 helper", message: "1 helper" }) : i18n._({ id: "ui.{count} helpers", message: "{count} helpers", values: { count } });
  return <span data-slot="aui_thread-list-item-helpers" className="text-muted-foreground ms-2 flex shrink-0 items-center gap-1 text-xs tabular-nums">
    <span aria-hidden className="flex items-center"><Icon className="size-3" strokeWidth={1.5} /><Icon className="-ms-1.5 size-3" strokeWidth={1.5} /></span>
    <span aria-hidden>{count}</span>
    {running ? <span aria-hidden data-slot="aui_thread-list-item-helpers-running" className="size-1.5 rounded-full" style={{ background: "var(--status-ok)" }} /> : null}
    <span className="sr-only">{running ? i18n._({ id: "ui.{words}, running", message: "{words}, running", values: { words } }) : words}</span>
  </span>;
};

const ThreadListItemGroups: FC<{ searchQuery?: string; groupLimit?: number; labels?: ThreadListLabels; visibleIds?: ReadonlySet<string> | null }> = ({
  searchQuery = "",
  groupLimit,
  labels,
  visibleIds = null,
}) => {
  const pin = useContext(ThreadListPinContext) ?? defaultPinConfig();
  const projects = useContext(ThreadListProjectsContext);
  const density = useContext(ThreadListDensityContext);
  const folderIds = useMemo(
    () => (projects ? new Set(projects.folders.map((folder) => folder.id)) : null),
    [projects],
  );
  const rowInfo = useContext(ThreadListRowInfoContext);
  const attentionIds = useMemo(() => {
    if (!rowInfo) return null;
    const ids = Object.keys(rowInfo).filter((id) => rowInfo[id]?.attention === true);
    return ids.length > 0 ? new Set(ids) : null;
  }, [rowInfo]);
  const sections = useMemo(() => {
    const map = new Map<string, ThreadListSection>();
    for (const [id, info] of Object.entries(rowInfo ?? {})) if (info.section) map.set(id, info.section);
    return map.size > 0 ? map : null;
  }, [rowInfo]);
  const attentionLabel = labels?.needsYou ?? i18n._({ id: "ui.Needs you", message: "Needs you" });
  // Sub-sessions: a row whose parent is in the list nests under it (not while searching).
  const allThreadIds = useAuiState((st) => st.threads.threadIds);
  const kidsOf = useMemo(() => {
    const map = new Map<string, string[]>();
    if (!rowInfo || searchQuery.trim()) return map;
    const known = new Set(allThreadIds);
    for (const id of allThreadIds) {
      const parent = rowInfo[id]?.parentId;
      if (parent && parent !== id && known.has(parent)) map.set(parent, [...(map.get(parent) ?? []), id]);
    }
    return map;
  }, [rowInfo, searchQuery, allThreadIds]);
  const nestedIds = useMemo(() => (kidsOf.size > 0 ? new Set([...kidsOf.values()].flat()) : null), [kidsOf]);
  const { threadIds, filteredIndices, groups: allGroups, looseIndices, byFolder } = useThreadListGroups(
    searchQuery,
    { pinnable: pin.pinnable, pinnedLabel: pin.pinned, folderIds, attentionIds, attentionLabel, nestedIds, visibleIds, sections },
  );
  const attentionGroup = allGroups && attentionIds && allGroups[0]?.label === attentionLabel ? allGroups[0] : null;
  const groups = attentionGroup && allGroups ? allGroups.slice(1) : allGroups;
  const query = searchQuery.trim();
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set());
  const moreLabel = labels?.showMore ?? i18n._({ id: "ui.Show more", message: "Show more" });
  const lessLabel = labels?.showLess ?? i18n._({ id: "ui.Show less", message: "Show less" });

  if (query && filteredIndices.length === 0) {
    return (
      <div
        data-slot="aui_thread-list-empty"
        className="text-muted-foreground px-2.5 py-4 text-sm"
      >
        {i18n._({ id: "ui.No threads found", message: "No threads found" })}
      </div>
    );
  }

  const row = (index: number): React.ReactNode => {
    const id = threadIds[index] ?? "";
    const kids = kidsOf.get(id);
    return (
      <Fragment key={id}>
        <ThreadListPrimitive.ItemByIndex index={index} components={{ ThreadListItem }} />
        {kids && kids.length > 0 ? (
          <div data-slot="aui_thread-list-children" role="group" className="border-border ms-[var(--aui-thread-list-children-indent,1rem)] flex flex-col border-s ps-1">
            {kids.map((kid) => row(threadIds.indexOf(kid)))}
          </div>
        ) : null}
      </Fragment>
    );
  };
  const pinnedFolders = projects && !query && pin.pinnable ? projects.folders.filter((folder) => folder.pinned) : [];
  const pinnedProjectRows = projects
    ? pinnedFolders.map((folder) => (
        <ThreadListProjectRow key={folder.id} folder={folder} projects={projects} indices={byFolder.get(folder.id) ?? []} row={row} />
      ))
    : [];
  const pinnedLabel = (
    <div
      data-slot="aui_thread-list-group-label"
      className={cn("text-muted-foreground px-2.5 pb-[var(--aui-thread-list-group-label-pb,0.25rem)] text-[length:var(--aui-thread-list-group-label-font-size,0.75rem)] leading-4 font-medium", density === "compact" ? "pt-[var(--aui-thread-list-group-label-pt,1rem)] first:pt-[var(--aui-thread-list-group-label-first-pt,0.5rem)]" : "pt-[var(--aui-thread-list-group-label-pt,0.75rem)]")}
    >
      {pin.pinned}
    </div>
  );
  const section =
    projects && !query ? (
      <ThreadListProjectsSection
        projects={projects}
        byFolder={byFolder}
        row={row}
        skip={new Set(pinnedFolders.map((folder) => folder.id))}
      />
    ) : null;

  if (!groups) {
    return (
      <>
        {pinnedProjectRows.length > 0 ? pinnedLabel : null}
        {pinnedProjectRows}
        {section}
        {looseIndices.map(row)}
      </>
    );
  }

  // Needs you leads, then Pinned (when present), then Projects, then the day groups.
  const pinnedFirst = pin.pinnable && groups[0]?.label === pin.pinned ? groups[0] : null;
  const rest = pinnedFirst ? groups.slice(1) : groups;
  const renderGroup = (group: ThreadListGroup, leading?: React.ReactNode) => {
    const foldable = groupLimit !== undefined && groupLimit > 0 && group.label !== pin.pinned;
    const expanded = expandedGroups.has(group.label);
    const shown = foldable && !expanded ? group.indices.slice(0, groupLimit) : group.indices;
    return (
    <Fragment key={group.label}>
      <div
        data-slot="aui_thread-list-group-label"
        className={cn("text-muted-foreground px-2.5 pb-[var(--aui-thread-list-group-label-pb,0.25rem)] text-[length:var(--aui-thread-list-group-label-font-size,0.75rem)] leading-4 font-medium", density === "compact" ? "pt-[var(--aui-thread-list-group-label-pt,1rem)] first:pt-[var(--aui-thread-list-group-label-first-pt,0.5rem)]" : "pt-[var(--aui-thread-list-group-label-pt,0.75rem)]")}
      >
        {group.icon ? <SectionIcon name={group.icon} /> : null}{group.label}
      </div>
      {leading}
      {shown.map(row)}
      {foldable && group.indices.length > groupLimit! ? (
        <Button variant="ghost" data-slot="aui_thread-list-group-show-more" className={cn("text-muted-foreground justify-start px-2.5 text-sm font-normal", density === "compact" ? "h-9 rounded-lg" : "h-8 rounded-md")} onClick={() => setExpandedGroups((current) => {
          const next = new Set(current);
          if (expanded) next.delete(group.label); else next.add(group.label);
          return next;
        })}>{expanded ? lessLabel : moreLabel}</Button>
      ) : null}
    </Fragment>
    );
  };
  return (
    <>
      {attentionGroup ? (
        <Fragment key="needs-you">
          <div data-slot="aui_thread-list-group-label" data-group="needs-you" className={cn("px-2.5 pb-[var(--aui-thread-list-group-label-pb,0.25rem)] text-[length:var(--aui-thread-list-group-label-font-size,0.75rem)] leading-4 font-medium text-[color:var(--status-attention-ink)]", density === "compact" && "pt-2")}>{attentionGroup.label}</div>
          {attentionGroup.indices.map(row)}
        </Fragment>
      ) : null}
      {pinnedFirst ? renderGroup(pinnedFirst, pinnedProjectRows) : pinnedProjectRows.length > 0 ? (
        <>
          {pinnedLabel}
          {pinnedProjectRows}
        </>
      ) : null}
      {section}
      {rest.map((group) => renderGroup(group))}
    </>
  );
};

/** The projects section: its label (with "+" when the host allows), then
 * one collapsible row per project with its chats indented under it. */
const ThreadListProjectsSection: FC<{
  projects: ResolvedProjects;
  byFolder: Map<string, number[]>;
  row: (index: number) => React.ReactNode;
  /** Projects already drawn under Pinned. */
  skip?: ReadonlySet<string>;
}> = ({ projects, byFolder, row, skip }) => {
  const density = useContext(ThreadListDensityContext);
  const { labels } = projects;
  const [creating, setCreating] = useState(false);
  const [sectionOpen, setSectionOpen] = useState(true);
  const [allProjects, setAllProjects] = useState(false);
  const canCreate = projects.canManage && Boolean(projects.onCreate || projects.onNew);
  if (projects.folders.length === 0 && !canCreate) return null;
  const listed = projects.folders.filter((folder) => !skip?.has(folder.id));
  const shownFolders = allProjects ? listed : listed.slice(0, PROJECT_LIST_PREVIEW_COUNT);
  return (
    <div data-slot="aui_thread-list-projects" data-density={density} className={cn("flex flex-col", density === "compact" ? "gap-0" : "gap-0.5")}>
      <div
        data-slot="aui_thread-list-group-label"
        className={cn("text-muted-foreground flex items-center justify-between px-2.5 pb-[var(--aui-thread-list-group-label-pb,0.25rem)] text-[length:var(--aui-thread-list-group-label-font-size,0.75rem)] leading-4 font-medium", density === "compact" ? "pt-[var(--aui-thread-list-group-label-pt,1rem)] first:pt-[var(--aui-thread-list-group-label-first-pt,0.5rem)]" : "pt-[var(--aui-thread-list-group-label-pt,0.75rem)]")}
      >
        <button
          type="button"
          data-slot="aui_thread-list-projects-toggle"
          aria-expanded={sectionOpen}
          onClick={() => setSectionOpen((open) => !open)}
          className="focus-visible:ring-ring/50 hover:text-foreground flex items-center gap-1 rounded-sm outline-none focus-visible:ring-1"
        >
          <span>{labels.projects}</span>
          <ChevronRightIcon
            aria-hidden
            data-slot="aui_thread-list-projects-chevron"
            className={cn("size-3 shrink-0 transition-transform motion-reduce:transition-none", sectionOpen && "rotate-90")}
          />
        </button>
        {canCreate || projects.onSeeAll ? (
          <div className="flex items-center gap-0.5">
            {projects.onSeeAll ? (
              <Button
                variant="ghost"
                size="icon"
                data-slot="aui_thread-list-projects-see-all"
                aria-label={labels.seeAll}
                className={cn("size-6 min-h-[24px] min-w-[24px] p-0", HIT_PACKED)}
                onClick={() => projects.onSeeAll?.()}
              >
                <SlidersHorizontalIcon className="size-3.5" />
              </Button>
            ) : null}
            {canCreate ? (
              <Button
                variant="ghost"
                size="icon"
                data-slot="aui_thread-list-section-action"
                aria-label={labels.newProject}
                // A 24px box with a packed hit layer: it never reaches the neighbouring icon.
                className={cn("size-6 min-h-[24px] min-w-[24px] p-0", HIT_PACKED)}
                onClick={() => (projects.onNew ? projects.onNew() : setCreating(true))}
              >
                <PlusIcon className="size-3.5" />
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {canCreate && !projects.onNew ? (
        <NewProjectDialog
          open={creating}
          onOpenChange={setCreating}
          labels={labels}
          onCreate={async (name) => {
            // The dialog closes whether or not the host's save succeeds;
            // the host says what went wrong.
            try {
              await projects.onCreate?.(name);
            } finally {
              setCreating(false);
            }
          }}
        />
      ) : null}
      {(sectionOpen ? shownFolders : [])
        .map((folder) => (
          <ThreadListProjectRow
            key={folder.id}
            folder={folder}
            projects={projects}
            indices={byFolder.get(folder.id) ?? []}
            row={row}
          />
        ))}
      {sectionOpen && listed.length > PROJECT_LIST_PREVIEW_COUNT ? (
        <Button
          variant="ghost"
          data-slot="aui_thread-list-projects-show-more"
          className={cn("text-muted-foreground justify-start px-2.5 text-sm font-normal", density === "compact" ? "h-9 rounded-lg" : "h-8 rounded-md")}
          onClick={() => setAllProjects((all) => !all)}
        >
          {allProjects ? labels.showLess : labels.showMore}
        </Button>
      ) : null}
    </div>
  );
};

/** The modal that makes a project: a name field and a Create button. */
const NewProjectDialog: FC<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  labels: Required<ThreadListProjectLabels>;
  onCreate: (name: string) => void | Promise<void>;
}> = ({ open, onOpenChange, labels, onCreate }) => {
  const [value, setValue] = useState("");
  const name = value.trim();
  useEffect(() => {
    if (open) setValue("");
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-slot="aui_thread-list-new-project-dialog" className="sm:max-w-md">
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (name) Promise.resolve(onCreate(name)).catch(() => {});
          }}
        >
          <DialogHeader>
            <DialogTitle>{labels.newProject}</DialogTitle>
          </DialogHeader>
          <Input
            autoFocus
            data-slot="aui_thread-list-new-project-name"
            aria-label={labels.projectName}
            placeholder={labels.projectName}
            maxLength={80}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {labels.cancel}
            </Button>
            <Button type="submit" disabled={!name}>
              {labels.create}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

/** One inline name field, for making and renaming a project: Enter keeps
 * it, Escape or an empty name drops it. */
const ProjectNameField: FC<{
  label: string;
  placeholder: string;
  initial: string;
  onDone: (name: string | null) => void | Promise<void>;
}> = ({ label, placeholder, initial, onDone }) => {
  const [value, setValue] = useState(initial);
  const settled = useRef(false);
  const finish = (keep: boolean) => {
    if (settled.current) return;
    settled.current = true;
    const name = value.trim();
    // A host whose save fails reports it itself; nothing is left pending here.
    Promise.resolve(onDone(keep && name && name !== initial ? name : null)).catch(() => {});
  };
  return (
    <Input
      autoFocus
      data-slot="aui_thread-list-project-name"
      aria-label={label}
      placeholder={placeholder}
      maxLength={80}
      value={value}
      className="h-8 min-w-0 ps-2.5 text-sm"
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => finish(true)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          finish(true);
        } else if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          finish(false);
        }
      }}
    />
  );
};

const ThreadListProjectRow: FC<{
  folder: ThreadListProjectFolder;
  projects: ResolvedProjects;
  indices: number[];
  row: (index: number) => React.ReactNode;
}> = ({ folder, projects, indices, row }) => {
  const density = useContext(ThreadListDensityContext);
  const aui = useAui();
  const { labels } = projects;
  const activeId = useAuiState((s) => s.threads.mainThreadId);
  const threadIds = useAuiState((s) => s.threads.threadIds);
  const holdsActive = indices.some((index) => threadIds[index] === activeId);
  const [open, setOpen] = useState(projects.defaultOpen === true || holdsActive);
  const [showAll, setShowAll] = useState(false);
  const [mode, setMode] = useState<"idle" | "rename" | "confirm">("idle");
  const [dropping, setDropping] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // A chat opened from elsewhere (search, a new chat in this project) opens
  // its project so the person can see where it is.
  useEffect(() => {
    if (holdsActive) setOpen(true);
  }, [holdsActive]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowRight" && !open) {
      event.preventDefault();
      setOpen(true);
    } else if (event.key === "ArrowLeft" && open) {
      event.preventDefault();
      setOpen(false);
    }
  };

  const acceptsDrop = (event: DragEvent) =>
    projects.canMove && event.dataTransfer.types.includes(THREAD_DRAG_TYPE);
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    setDropping(false);
    if (!acceptsDrop(event)) return;
    event.preventDefault();
    const threadId = event.dataTransfer.getData(THREAD_DRAG_TYPE);
    if (!threadId) return;
    const item = aui.threads().item({ id: threadId });
    const custom = item.getState().custom;
    if (threadFolderId(custom) === folder.id) return;
    void item.updateCustom({ ...custom, folder_id: folder.id });
    setOpen(true);
  };

  const visible = showAll ? indices : indices.slice(0, PROJECT_PREVIEW_COUNT);
  const restoreFocus = useCallback(() => triggerRef.current?.focus(), []);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div
        data-slot="aui_thread-list-project"
        data-drop-target={dropping || undefined}
        className={cn("group data-[drop-target]:ring-ring/50 relative flex items-center transition-colors data-[drop-target]:ring-1", density === "compact" ? "h-9 min-h-9 rounded-lg" : "h-8")}
        onDragOver={(event) => {
          if (!acceptsDrop(event)) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setDropping(true);
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={onDrop}
      >
        {mode === "rename" ? (
          <ProjectNameField
            label={labels.rename}
            placeholder={labels.projectName}
            initial={folder.name}
            onDone={async (name) => {
              try {
                if (name) await projects.onRename?.(folder.id, name);
              } finally {
                setMode("idle");
                restoreFocus();
              }
            }}
          />
        ) : projects.onOpen ? (
          <>
            <button
              type="button"
              data-slot="aui_thread-list-project-open"
              onClick={() => projects.onOpen?.(folder.id)}
              className="focus-visible:ring-ring/50 flex h-full min-w-0 flex-1 items-center gap-2 rounded-[inherit] text-start outline-none group-hover:pe-16 group-has-focus-visible:pe-16 group-has-data-[state=open]:pe-16 [@media(hover:none)]:pe-16 focus-visible:ring-1"
            >
              <ProjectMark icon={folder.icon} color={folder.color} />
              <span data-slot="aui_thread-list-project-title" className="min-w-0 flex-1 truncate">
                {folder.name}
              </span>
            </button>
            <CollapsibleTrigger asChild>
              <button
                ref={triggerRef}
                type="button"
                data-slot="aui_thread-list-project-trigger"
                aria-label={labels.toggleChats}
                onKeyDown={onKeyDown}
                className="focus-visible:ring-ring/50 relative flex h-full w-7 shrink-0 items-center justify-center rounded-[inherit] outline-none focus-visible:ring-1"
              >
                <ChevronRightIcon
                  aria-hidden
                  data-slot="aui_thread-list-project-chevron"
                  className={cn(
                    "text-muted-foreground size-3.5 shrink-0 [display:var(--aui-thread-list-project-chevron-display,block)] transition-transform motion-reduce:transition-none",
                    open && "rotate-90",
                  )}
                />
              </button>
            </CollapsibleTrigger>
          </>
        ) : (
          <CollapsibleTrigger asChild>
            <button
              ref={triggerRef}
              type="button"
              data-slot="aui_thread-list-project-trigger"
              onKeyDown={onKeyDown}
              className="focus-visible:ring-ring/50 flex h-full min-w-0 flex-1 items-center gap-2 rounded-[inherit] text-start outline-none group-hover:pe-9 group-has-focus-visible:pe-9 group-has-data-[state=open]:pe-9 [@media(hover:none)]:pe-9 focus-visible:ring-1"
            >
              <ProjectMark icon={folder.icon} color={folder.color} />
              <span data-slot="aui_thread-list-project-title" className="min-w-0 flex-1 truncate">
                {folder.name}
              </span>
              <ChevronRightIcon
                aria-hidden
                data-slot="aui_thread-list-project-chevron"
                className={cn(
                  "text-muted-foreground size-3.5 shrink-0 [display:var(--aui-thread-list-project-chevron-display,block)] transition-transform motion-reduce:transition-none",
                  open && "rotate-90",
                )}
              />
            </button>
          </CollapsibleTrigger>
        )}
        {mode !== "rename" && (projects.onNewChat || projects.onEdit || projects.onPin || (projects.canManage && (projects.onRename || projects.onDelete))) ? (
          <DropdownMenuPrimitive.Root>
            <DropdownMenuPrimitive.Trigger asChild>
              <Button
                variant="ghost"
                size="icon"
                data-slot="aui_thread-list-project-more"
                className="data-[state=open]:bg-accent absolute end-1.5 top-1/2 size-6 min-h-[24px] min-w-[24px] -translate-y-1/2 p-0 opacity-0 [@media(hover:none)]:opacity-100 group-hover:opacity-100 group-has-focus-visible:opacity-100 data-[state=open]:opacity-100 before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-['']"
              >
                <MoreHorizontalIcon className="size-3.5" />
                <span className="sr-only">{labels.projectOptions}</span>
              </Button>
            </DropdownMenuPrimitive.Trigger>
            <DropdownMenuPrimitive.Portal>
              <DropdownMenuPrimitive.Content
                side="right"
                align="start"
                sideOffset={6}
                data-slot="aui_thread-list-project-more-content"
                className={menuContentClass}
              >
                {projects.onNewChat ? (
                  <DropdownMenuPrimitive.Item className={menuItemClass} onSelect={() => projects.onNewChat?.(folder.id)}>
                    <PencilIcon className="size-4" />
                    {labels.newChatInProject}
                  </DropdownMenuPrimitive.Item>
                ) : null}
                {projects.canManage && projects.onEdit ? (
                  <DropdownMenuPrimitive.Item className={menuItemClass} onSelect={() => projects.onEdit?.(folder.id)}>
                    <PencilIcon className="size-4" />
                    {labels.editProject}
                  </DropdownMenuPrimitive.Item>
                ) : null}
                {projects.onPin ? (
                  <DropdownMenuPrimitive.Item className={menuItemClass} onSelect={() => projects.onPin?.(folder.id, !folder.pinned)}>
                    {folder.pinned ? <PinOffIcon className="size-4" /> : <PinIcon className="size-4" />}
                    {folder.pinned ? labels.unpinProject : labels.pinProject}
                  </DropdownMenuPrimitive.Item>
                ) : null}
                {projects.canManage && projects.onRename ? (
                  <DropdownMenuPrimitive.Item className={menuItemClass} onSelect={() => setMode("rename")}>
                    <PencilIcon className="size-4" />
                    {labels.rename}
                  </DropdownMenuPrimitive.Item>
                ) : null}
                {projects.canManage && projects.onDelete ? (
                  <DropdownMenuPrimitive.Item className={destructiveItemClass} onSelect={() => setMode("confirm")}>
                    <TrashIcon className="size-4" />
                    {labels.delete}
                  </DropdownMenuPrimitive.Item>
                ) : null}
              </DropdownMenuPrimitive.Content>
            </DropdownMenuPrimitive.Portal>
          </DropdownMenuPrimitive.Root>
        ) : null}
      </div>
      {mode === "confirm" ? (
        <div
          role="group"
          aria-label={labels.confirmDelete}
          data-slot="aui_thread-list-project-confirm"
          className="flex flex-col gap-1.5 px-2.5 py-2 text-sm"
        >
          <span>{labels.confirmDelete}</span>
          <div className="flex gap-1.5">
            <Button
              variant="destructive"
              size="sm"
              autoFocus
              onClick={() => {
                setMode("idle");
                Promise.resolve(projects.onDelete?.(folder.id)).catch(() => {});
              }}
            >
              {labels.delete}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setMode("idle");
                restoreFocus();
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setMode("idle");
                  restoreFocus();
                }
              }}
            >
              {labels.cancel}
            </Button>
          </div>
        </div>
      ) : null}
      <CollapsibleContent
        data-slot="aui_thread-list-project-items"
        className="overflow-hidden ps-[var(--aui-thread-list-project-items-indent,1rem)] data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down motion-reduce:animate-none"
      >
        <div className="flex flex-col gap-0.5 pt-0.5">
          {indices.length === 0 ? (
            <div data-slot="aui_thread-list-project-empty" className="text-muted-foreground px-[var(--aui-thread-list-project-note-padding-x,0.625rem)] py-1.5 text-[length:var(--aui-thread-list-project-note-font-size,0.75rem)] leading-4">
              {labels.empty}
            </div>
          ) : (
            visible.map(row)
          )}
          {indices.length > PROJECT_PREVIEW_COUNT ? (
            <Button
              variant="ghost"
              data-slot="aui_thread-list-project-show-more"
              aria-expanded={showAll}
              className="text-muted-foreground h-[var(--aui-thread-list-project-show-more-height,2rem)] justify-start rounded-md px-[var(--aui-thread-list-project-note-padding-x,0.625rem)] text-[length:var(--aui-thread-list-project-show-more-font-size,0.875rem)] leading-5 font-normal"
              onClick={() => setShowAll((all) => !all)}
            >
              {showAll ? labels.showLess : labels.showMore}
            </Button>
          ) : null}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
};

export const ThreadListNew = forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<typeof Button> & { labelClassName?: string; label?: string; density?: ThreadListDensity; tourId?: string }
>(({ className, labelClassName, children, label = i18n._({ id: "ui.New chat", message: "New chat" }), density = "default", tourId, ...props }, ref) => {
  return (
    <ThreadListPrimitive.New asChild>
      <Button
        ref={ref}
        variant="ghost"
        data-slot="aui_thread-list-new"
        data-density={density}
        data-tour={tourId}
        className={cn(
          "hover:bg-muted data-active:bg-muted justify-start text-sm font-normal",
          density === "compact"
            ? "relative h-9 min-h-9 gap-2.5 rounded-lg border-0 bg-transparent px-2.5 shadow-none before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-['']"
            : cn("h-8 gap-2 rounded-md px-2.5", hitArea(2)),
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            <PlusIcon
              data-slot="aui_thread-list-new-icon"
              className="size-4 shrink-0"
            />
            <span
              data-slot="aui_thread-list-new-label"
              className={cn("whitespace-nowrap", labelClassName)}
            >
              {label}
            </span>
          </>
        )}
      </Button>
    </ThreadListPrimitive.New>
  );
});

ThreadListNew.displayName = "ThreadListNew";

const ThreadListSkeleton: FC = () => {
  const density = useContext(ThreadListDensityContext);
  return (
    <div className="flex flex-col gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <div
          key={i}
          role="status"
          aria-label={i18n._({ id: "ui.Loading threads", message: "Loading threads" })}
          data-slot="aui_thread-list-skeleton-wrapper"
          data-density={density}
          className={cn("flex items-center px-2.5", density === "compact" ? "h-9 min-h-9" : "h-8")}
        >
          <Skeleton
            data-slot="aui_thread-list-skeleton"
            className="h-3.5 w-full"
          />
        </div>
      ))}
    </div>
  );
};

export const ThreadListItem: FC = () => {
  const density = useContext(ThreadListDensityContext);
  const isRunning = useAuiState((s) => s.threadListItem.isRunning);
  const projects = useContext(ThreadListProjectsContext);
  const threadId = useAuiState((s) => s.threadListItem.id);
  const status = useContext(ThreadListItemStatusContext)?.[threadId];
  const info = useContext(ThreadListRowInfoContext)?.[threadId];
  const KindIcon = info ? getIcon(info.icon) : null;
  const pageRow = projects?.rowVariant === "page" ? projects.pageRows?.[threadId] : undefined;
  const draggable = Boolean(projects?.canMove && projects.folders.length > 0);
  const { pinnable } = useContext(ThreadListPinContext) ?? defaultPinConfig();
  const isPinned = useAuiState((s) => isThreadPinned(s.threadListItem.custom));
  const [isRenaming, setIsRenaming] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef(false);

  useEffect(() => {
    if (isRenaming || !restoreFocusRef.current) return;
    restoreFocusRef.current = false;
    triggerRef.current?.focus();
  }, [isRenaming]);

  return (
    <ThreadListItemPrimitive.Root
      draggable={draggable && !isRenaming ? true : undefined}
      onDragStart={
        draggable
          ? (event: DragEvent<HTMLDivElement>) => {
              event.dataTransfer.setData(THREAD_DRAG_TYPE, threadId);
              event.dataTransfer.effectAllowed = "move";
            }
          : undefined
      }
      data-slot="aui_thread-list-item"
      data-density={density}
      className={cn(
        "group hover:bg-muted focus-visible:bg-muted data-active:bg-muted has-focus-visible:bg-muted has-data-[state=open]:bg-muted relative flex items-center rounded-md transition-colors focus-visible:outline-none",
        pageRow ? "min-h-16" : info ? "my-px min-h-14 rounded-lg" : density === "compact" ? "h-9 min-h-9 rounded-lg" : "h-8",
      )}
    >
      {isRenaming ? (
        <ThreadListItemRename
          onDone={(restoreFocus) => {
            restoreFocusRef.current = restoreFocus;
            setIsRenaming(false);
          }}
        />
      ) : (
        <ThreadListItemPrimitive.Trigger
          ref={triggerRef}
          data-slot="aui_thread-list-item-trigger"
          data-density={density}
          className={cn(
            "focus-visible:ring-ring/50 flex h-full min-w-0 flex-1 items-center px-2.5 text-start text-sm outline-none group-hover:pe-9 group-has-focus-visible:pe-9 group-has-data-[state=open]:pe-9 group-data-active:pe-9 [@media(hover:none)]:pe-9 focus-visible:ring-1",
            density === "compact" ? "rounded-lg" : "rounded-md",
            pageRow && "gap-3 py-2",
            info && "py-2",
            density === "compact" ? "before:inset-[min(0px,calc((100%-49px)/2))]" : hitArea(2),
          )}
        >
          {pageRow?.projectIcon ? <ProjectMark icon={pageRow.projectIcon.icon} color={pageRow.projectIcon.color} /> : null}
          {pinnable && isPinned && (
            <PinIcon
              aria-hidden
              data-slot="aui_thread-list-item-pinned"
              className="text-muted-foreground me-1.5 size-3 shrink-0"
            />
          )}
          {info && KindIcon ? (
            <span data-slot="aui_thread-list-item-kind" {...(info.kindLabel ? { role: "img", "aria-label": info.kindLabel } : {})} className="text-muted-foreground relative me-2.5 flex size-4 shrink-0 items-center justify-center">
              {info.running ? <ActivityGlyph /> : <KindIcon aria-hidden className="size-4" strokeWidth={1.5} />}
              {info.badge ? <RowBadge badge={info.badge} /> : null}
            </span>
          ) : null}
          {!info && isRunning && (
            <Loader2Icon
              aria-hidden
              data-slot="aui_thread-list-item-running"
              className="text-muted-foreground me-1.5 size-3.5 shrink-0 animate-spin"
            />
          )}
          {info ? (
            <span className="flex min-w-0 flex-1 flex-col">
              <span data-slot="aui_thread-list-item-title" className="truncate text-[length:var(--pro-text-body,0.875rem)] font-normal">
                <ThreadListItemPrimitive.Title fallback={i18n._({ id: "ui.New Chat", message: "New Chat" })} />
              </span>
              {info.line ? <span data-slot="aui_thread-list-item-line" className="text-muted-foreground flex min-w-0 items-center gap-1 text-xs leading-[var(--aui-thread-list-line-height,1rem)]">
                {info.lineAvatar ? (info.lineAvatar.src ? <SafeImage data-slot="aui_thread-list-item-line-avatar" src={info.lineAvatar.src} alt="" className="size-3.5 shrink-0 rounded-full object-cover" /> : <span aria-hidden data-slot="aui_thread-list-item-line-avatar" className="bg-muted text-muted-foreground flex size-3.5 shrink-0 items-center justify-center rounded-full text-[9px] leading-none">{info.lineAvatar.initial}</span>) : null}
                <span className="min-w-0 truncate">{info.line}</span>
              </span> : null}
            </span>
          ) : pageRow ? (
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span data-slot="aui_thread-list-item-title" className="truncate font-medium">
                <ThreadListItemPrimitive.Title fallback={i18n._({ id: "ui.New Chat", message: "New Chat" })} />
              </span>
              {pageRow.preview ? <span data-slot="aui_thread-list-item-preview" className="text-muted-foreground truncate text-sm">{pageRow.preview}</span> : null}
            </span>
          ) : (
            <span data-slot="aui_thread-list-item-title" className="min-w-0 flex-1 truncate">
              <ThreadListItemPrimitive.Title fallback={i18n._({ id: "ui.New Chat", message: "New Chat" })} />
            </span>
          )}
          {pageRow?.date ? <time data-slot="aui_thread-list-item-date" dateTime={pageRow.date} className="text-muted-foreground shrink-0 text-sm">{formatRelative(pageRow.date)}</time> : null}
          {info?.helpers?.count ? <RowHelpers count={info.helpers.count} running={info.helpers.running} /> : null}
          {info?.waited ? <span data-slot="aui_thread-list-item-waited" className="ms-2 shrink-0 font-mono text-xs tabular-nums" style={{ color: info.badge === "needs_you" ? "var(--status-attention-ink)" : undefined }}>{info.waited}</span> : null}
          {!info && status ? <span data-slot="aui_thread-list-item-status" data-tone={status.tone ?? "neutral"} className={cn("min-w-0 max-w-[40%] truncate rounded-full bg-muted px-2 py-0.5 text-xs leading-4", status.tone === "working" && "text-muted-foreground", status.tone === "needs_you" && "bg-primary/12 text-primary", status.tone === "done" && "bg-status-ok/12 text-status-ok-ink", status.tone === "failed" && "bg-status-error/12 text-status-error-ink")}>{status.label}</span> : null}
          {isRunning && <span className="sr-only">{i18n._({ id: "ui.Running", message: "Running" })}</span>}
        </ThreadListItemPrimitive.Trigger>
      )}
      <ThreadListItemMore onRename={() => setIsRenaming(true)} />
    </ThreadListItemPrimitive.Root>
  );
};

const ThreadListItemRename: FC<{
  onDone: (restoreFocus: boolean) => void;
}> = ({ onDone }) => {
  const aui = useAui();
  const title = useAuiState((s) => s.threadListItem.title) ?? "";
  const [value, setValue] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);
  const settledRef = useRef(false);

  useEffect(() => {
    inputRef.current?.select();
  }, []);

  const commit = (restoreFocus: boolean) => {
    if (settledRef.current) return;
    settledRef.current = true;

    const next = value.trim();
    if (!next || next === title) {
      onDone(restoreFocus);
      return;
    }

    // Deferred so a synchronous throw lands on the rejection path too.
    Promise.resolve()
      .then(() => aui.threadListItem.rename(next))
      .then(
        () => onDone(restoreFocus),
        () => {
          settledRef.current = false;
          if (restoreFocus) inputRef.current?.focus();
        },
      );
  };

  const cancel = () => {
    if (settledRef.current) return;
    settledRef.current = true;
    onDone(true);
  };

  return (
    <Input
      ref={inputRef}
      autoFocus
      data-slot="aui_thread-list-item-rename"
      aria-label={i18n._({ id: "ui.Rename thread", message: "Rename thread" })}
      value={value}
      className="h-7 min-w-0 flex-1 ps-2.5 pe-9 text-sm"
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => commit(false)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit(true);
        } else if (event.key === "Escape") {
          event.preventDefault();
          cancel();
        }
      }}
    />
  );
};

const ThreadListItemMore: FC<{ onRename: () => void }> = ({ onRename }) => {
  const aui = useAui();
  const { pinnable, pin, unpin } = useContext(ThreadListPinContext) ?? defaultPinConfig();
  const isPinned = useAuiState((s) => isThreadPinned(s.threadListItem.custom));
  const projects = useContext(ThreadListProjectsContext);
  const folderId = useAuiState((s) => threadFolderId(s.threadListItem.custom));
  const [picking, setPicking] = useState(false);
  const canMove = Boolean(projects?.canMove);
  const moveTo = (next: string | null) => {
    const custom = aui.threadListItem().getState().custom;
    void aui.threadListItem().updateCustom({ ...custom, folder_id: next });
  };

  // updateCustom replaces the whole object, so keep the host's other keys.
  const togglePinned = () => {
    const custom = aui.threadListItem().getState().custom;
    void aui.threadListItem().updateCustom({ ...custom, pinned: !isPinned });
  };

  return (
    <ThreadListItemMorePrimitive.Root sharedFocusGroup onOpenChange={(open) => { if (!open) setPicking(false); }}>
      <ThreadListItemMorePrimitive.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          data-slot="aui_thread-list-item-more"
          className="data-[state=open]:bg-accent absolute end-1.5 top-1/2 size-6 min-h-[24px] min-w-[24px] -translate-y-1/2 p-0 opacity-0 [@media(hover:none)]:opacity-100 group-hover:opacity-100 group-has-focus-visible:opacity-100 group-data-active:opacity-100 data-[state=open]:opacity-100 before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-['']"
        >
          <MoreHorizontalIcon className="size-3.5" />
          <span className="sr-only">{i18n._({ id: "ui.More options", message: "More options" })}</span>
        </Button>
      </ThreadListItemMorePrimitive.Trigger>
      <ThreadListItemMorePrimitive.Content
        side="right"
        align="start"
        sideOffset={6}
        data-slot="aui_thread-list-item-more-content"
        className={menuContentClass}
      >
        {picking && projects ? (
          <>
            <ThreadListItemMorePrimitive.Item
              data-slot="aui_thread-list-item-more-item"
              className={menuItemClass}
              onSelect={(event) => {
                event.preventDefault();
                setPicking(false);
              }}
            >
              <ArrowLeftIcon className="size-4" />
              {projects.labels.back}
            </ThreadListItemMorePrimitive.Item>
            {projects.folders.map((folder) => (
              <ThreadListItemMorePrimitive.Item
                key={folder.id}
                data-slot="aui_thread-list-item-more-item"
                data-current={folder.id === folderId || undefined}
                disabled={folder.id === folderId}
                className={menuItemClass}
                onSelect={() => moveTo(folder.id)}
              >
                <FolderIcon className="size-4" />
                <span className="max-w-48 truncate">{folder.name}</span>
              </ThreadListItemMorePrimitive.Item>
            ))}
          </>
        ) : (
        <>
        <ThreadListItemMorePrimitive.Item
          data-slot="aui_thread-list-item-more-item"
          className="hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm outline-none select-none"
          onSelect={onRename}
        >
          <PencilIcon className="size-4" />
          {i18n._({ id: "ui.Rename", message: "Rename" })}
        </ThreadListItemMorePrimitive.Item>
        {pinnable && (
          <ThreadListItemMorePrimitive.Item
            data-slot="aui_thread-list-item-more-item"
            className="hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm outline-none select-none"
            onSelect={togglePinned}
          >
            {isPinned ? (
              <PinOffIcon className="size-4" />
            ) : (
              <PinIcon className="size-4" />
            )}
            {isPinned ? unpin : pin}
          </ThreadListItemMorePrimitive.Item>
        )}
        {canMove && projects && projects.folders.length > 0 ? (
          <ThreadListItemMorePrimitive.Item
            data-slot="aui_thread-list-item-more-item"
            className={menuItemClass}
            onSelect={(event) => {
              event.preventDefault();
              setPicking(true);
            }}
          >
            <FolderInputIcon className="size-4" />
            {projects.labels.moveTo}
          </ThreadListItemMorePrimitive.Item>
        ) : null}
        {canMove && projects && folderId ? (
          <ThreadListItemMorePrimitive.Item
            data-slot="aui_thread-list-item-more-item"
            className={menuItemClass}
            onSelect={() => moveTo(null)}
          >
            <FolderMinusIcon className="size-4" />
            {projects.labels.removeFromProject}
          </ThreadListItemMorePrimitive.Item>
        ) : null}
        <ThreadListItemPrimitive.Archive asChild>
          <ThreadListItemMorePrimitive.Item
            data-slot="aui_thread-list-item-more-item"
            className="hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm outline-none select-none"
          >
            <ArchiveIcon className="size-4" />
            {i18n._({ id: "ui.Archive", message: "Archive" })}
          </ThreadListItemMorePrimitive.Item>
        </ThreadListItemPrimitive.Archive>
        <ThreadListItemPrimitive.Delete asChild>
          <ThreadListItemMorePrimitive.Item
            data-slot="aui_thread-list-item-more-item"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive focus:bg-destructive/10 focus:text-destructive flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm outline-none select-none"
          >
            <TrashIcon className="size-4" />
            {i18n._({ id: "ui.Delete", message: "Delete" })}
          </ThreadListItemMorePrimitive.Item>
        </ThreadListItemPrimitive.Delete>
        </>
        )}
      </ThreadListItemMorePrimitive.Content>
    </ThreadListItemMorePrimitive.Root>
  );
};
