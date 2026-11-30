import { useContext } from "react";
import { keepPreviousData, useInfiniteQuery, useQuery, type InfiniteData, type UseQueryResult } from "@tanstack/react-query";
import { request } from "@/kit/http";
import type { Binding } from "@/kit/schema/types";
import {
  PackageScopeContext,
  packageBindingRefused,
  reportPageRejected,
  resolveParams,
  underPluginApi,
} from "@/kit/schema/packageScope";

// `host` (a host.* RPC method, platform plan 4.9) has no page this
// session builds against it - People/Privacy/Settings stayed hand-
// written React (docs/dev.md's A2UI entry has the reasoning) and
// Memory's own real schema page only ever binds to `route`. Throwing
// here rather than silently no-oping: a page authored against `host`
// today would otherwise render an empty list with no signal that
// nothing was ever fetched.
//
// APP-KIND-02: inside a package page (PackageScopeContext) a binding reaches only
// that package: `source: "package"` is a POST to its own data route with `params` as
// the body, and a route binding must stay under `/api/plugins/<id>/`. Anything else is
// refused here, once, before any request is made. A `package` binding outside a
// package page has no package to ask and is refused the same way.
export function useBinding<T>(binding: Binding | undefined, state: Record<string, unknown> = {}): UseQueryResult<T> {
  const active = Boolean(binding);
  const target = binding ?? { source: "route" as const, path: "/__binding_disabled" };
  if (target.source === "host") {
    throw new Error(`kit/schema: binding.source "host" has no interpreter support yet (bound path: ${target.path})`);
  }
  const scope = useContext(PackageScopeContext);
  const allowed = target.source === "package" ? scope !== null : scope === null || underPluginApi(target.path, scope.packageId);
  const resolved = target.source === "package" ? resolveParams(target.params, state) : null;
  // A refused binding gets its own key, so its error can never overwrite the entry
  // another page (Memory) holds under the real path.
  const key = !active ? ["schema-binding", "disabled"] : !allowed
    ? ["schema-binding", "refused"]
    : target.source === "package" && scope
      ? ["schema-binding", "package", scope.packageId, target.path, resolved!.keyParams, resolved!.nonces]
      : ["schema-binding", target.path];
  return useQuery<T>({
    queryKey: key,
    enabled: active,
    // A page whose state changes the request (a channel's key, a search's text) keeps showing what it had until the new answer
    // arrives, so the content never blanks to a skeleton and back.
    placeholderData: keepPreviousData,
    queryFn: () => {
      if (!active || !allowed || (target.source === "package" && !scope)) {
        reportPageRejected();
        throw new Error(packageBindingRefused());
      }
      if (target.source === "package") {
        return request<T>(`/api/plugins/${scope!.packageId}/data/${target.path}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(resolved!.body),
        });
      }
      return request<T>(target.path);
    },
  });
}

/** MEDIA-SCALE-01: how a long list asks for more. The data route answers `limit` rows at a time, each carrying a position (`cursor_field`); the next
 * request sends the last row's position back as `param`. A page shorter than `page_size` is the end. */
export interface PagingConfig { param?: string; cursor_field?: string; page_size?: number }

/** A list binding that may be paged: the rows of every page loaded so far, in order, plus what the list needs to load the next. Without `paging` it is one request, as `useBinding`. */
export function useListBinding<T extends Record<string, unknown>>(binding: Binding, state: Record<string, unknown> = {}, paging?: PagingConfig) {
  if (binding.source === "host") {
    throw new Error(`kit/schema: binding.source "host" has no interpreter support yet (bound path: ${binding.path})`);
  }
  const scope = useContext(PackageScopeContext);
  const allowed = binding.source === "package" ? scope !== null : scope === null || underPluginApi(binding.path, scope.packageId);
  const resolved = binding.source === "package" ? resolveParams(binding.params, state) : null;
  const key = !allowed
    ? ["schema-binding", "refused"]
    : binding.source === "package" && scope
      ? ["schema-binding", "package", scope.packageId, binding.path, resolved!.keyParams, resolved!.nonces]
      : ["schema-binding", binding.path];
  const param = paging?.param ?? "after";
  const cursorField = paging?.cursor_field ?? "cursor";
  const size = paging?.page_size ?? 50;
  const query = useInfiniteQuery<unknown, Error, InfiniteData<unknown>, unknown[], string | null>({
    queryKey: [...key, paging ? "paged" : "all", paging ? size : 0],
    initialPageParam: null,
    placeholderData: keepPreviousData,
    queryFn: ({ pageParam }) => {
      if (!allowed || (binding.source === "package" && !scope)) {
        reportPageRejected();
        throw new Error(packageBindingRefused());
      }
      if (binding.source === "package") {
        const body = paging ? { ...(resolved!.body as Record<string, unknown>), limit: size, ...(pageParam ? { [param]: pageParam } : {}) } : resolved!.body;
        return request<unknown>(`/api/plugins/${scope!.packageId}/data/${binding.path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      }
      return request<unknown>(binding.path);
    },
    getNextPageParam: (last) => {
      if (!paging || !Array.isArray(last) || last.length < size) return undefined;
      const cursor = (last[last.length - 1] as Record<string, unknown> | undefined)?.[cursorField];
      return typeof cursor === "string" && cursor !== "" ? cursor : undefined;
    },
  });
  const data = query.data ? (query.data.pages.flatMap((page) => (Array.isArray(page) ? page : page === undefined || page === null ? [] : [page])) as T[]) : undefined;
  return { data, isError: query.isError, isFetching: query.isFetching, refetch: query.refetch, fetchNextPage: query.fetchNextPage, hasNextPage: query.hasNextPage, isFetchingNextPage: query.isFetchingNextPage };
}
