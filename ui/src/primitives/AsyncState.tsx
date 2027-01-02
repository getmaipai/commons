import { PageSkeleton } from "./PageSkeleton";
import { RowsSkeleton } from "./RowsSkeleton";
import type { ReactNode } from "react";
import { ErrorState } from "@/kit/elements/error-state";
import { EmptyState, type EmptyStateActionVariant } from "@/kit/primitives/EmptyState";
import { RouteSkeleton } from "@/kit/primitives/RouteSkeleton";
import { i18n } from "@/kit/i18n"

interface AsyncStateProps<T> {
  /** `undefined` means still loading, `null` means the fetch itself
   * failed (see `error`), any other value is the real data - the same
   * three-state shape the copy-pasted triads across Chat, Memory,
   * Privacy, People and the settings renderer each hand-rolled before
   * this existed (docs/BACKLOG.md > "Kit gaps found by the audit"). */
  data: T | null | undefined;
  error?: boolean;
  /** TanStack Query's own `isFetching`: true for the initial load AND
   * for a retry in flight. Without this, a query whose `isError` stays
   * true until a retry actually settles (TanStack Query's own behavior -
   * `refetch()` does not clear it early) left `onRetry` looking
   * unresponsive: the same stale error page stayed up, with no visual
   * change at all, for however long the retry took (a code review,
   * 2026-09-05). Optional so a caller with no query behind it (a plain
   * boolean `error`) isn't forced to invent one. */
  isFetching?: boolean;
  onRetry: () => void;
  /** The catalogue message (`spec/errors/errors.json`'s `ui_message`)
   * already arrives on the failed response as `ApiError.message` - the
   * backend resolves the code before the frontend ever sees it, so
   * there is nothing to look up here. This is only the fallback for a
   * failure that never reached the API layer at all. */
  errorMessage?: string;
  /** `page` (default) centres the failure in the free space. `row` is one compact line (icon, message, Try again, wrapping under the message on a phone) that reserves no height: for a shelf or block inside a page. */
  errorLayout?: "page" | "row";
  emptyIcon?: string;
  emptyText?: string;
  emptyActionLabel?: string;
  emptyActionVariant?: EmptyStateActionVariant;
  onEmptyAction?: () => void;
  isEmpty?: (data: T) => boolean;
  loadingLabel?: string;
  /** "page" draws a hero box and tile rows instead of three bars, for a page that is mostly media. */
  loadingShape?: "bars" | "page" | "rows";
  /** With `loadingShape="rows"`: how many rows are about to appear, so the placeholder is as tall as the card it stands in for. Default 3. */
  loadingRows?: number;
  children: (data: T) => ReactNode;
}

// The kit's one loading/error/empty triad (docs/BACKLOG.md's "AsyncState"
// gap): every page bound the same three states by hand, each with its own
// spinner, its own retry button and its own empty-state copy. This is the
// one implementation the org's "a second copy of anything is wrong even
// when it is faster" standard asks for, built on the generated Skeleton
// and Button rather than a hand-rolled spinner div.
export function AsyncState<T>({
  data,
  error,
  isFetching,
  onRetry,
  errorLayout = "page",
  errorMessage = i18n._({ id: "ui.Something went wrong.", message: "Something went wrong." }),
  emptyIcon = "inbox",
  emptyText = i18n._({ id: "ui.Nothing here yet.", message: "Nothing here yet." }),
  emptyActionLabel,
  emptyActionVariant,
  onEmptyAction,
  isEmpty,
  loadingLabel = i18n._({ id: "ui.Loading", message: "Loading" }),
  loadingShape = "bars",
  loadingRows,
  children,
}: AsyncStateProps<T>) {
  const loading = loadingShape === "page" ? <PageSkeleton label={loadingLabel} /> : loadingShape === "rows" ? <RowsSkeleton rows={loadingRows} label={loadingLabel} /> : <RouteSkeleton label={loadingLabel} />;

  // Checked before `error`: a query's `isError` stays true until a
  // retry actually settles, so without this a retry in flight looked
  // identical to not having retried at all.
  if (isFetching && data === undefined) return loading;

  if (error) {
    return (
      <div data-slot="async-error" data-layout={errorLayout} className={errorLayout === "row" ? "flex w-full py-2" : "flex flex-1 flex-col items-center justify-center p-8"}>
        <ErrorState
          layout="inline"
          className={errorLayout === "row" ? "flex-wrap items-center" : undefined}
          title={errorMessage}
          retrying={false}
          onRetry={onRetry}
          retryLabel={i18n._({ id: "ui.Try again", message: "Try again" })}
        />
      </div>
    );
  }

  if (data === undefined) return loading;

  if (data === null || (isEmpty && isEmpty(data))) {
    return <EmptyState icon={emptyIcon} text={emptyText} actionLabel={emptyActionLabel} actionVariant={emptyActionVariant} onAction={onEmptyAction} />;
  }

  return <>{children(data)}</>;
}
