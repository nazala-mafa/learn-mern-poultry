import { useEffect, useSyncExternalStore } from "react";

/** Datatable state that lives in the URL: `#/users?page=2&search=budi&sort=name&order=desc&role=staff`. */
export type TableQuery = {
  page: number;
  perPage: number;
  search: string;
  sort?: string;
  order: "asc" | "desc";
  filters: Record<string, string>;
};

export const PAGE_SIZES = [10, 25, 50];

export const subscribeHash = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

type Options = { sortable: string[]; filters: string[] };

/** Invalid values typed into the URL fall back to the defaults. */
function parse(hash: string, { sortable, filters }: Options): TableQuery {
  const params = new URLSearchParams(hash.split("?")[1]);
  const page = Number(params.get("page"));
  const perPage = Number(params.get("perPage"));
  const sort = params.get("sort");
  return {
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    perPage: PAGE_SIZES.includes(perPage) ? perPage : PAGE_SIZES[0],
    search: (params.get("search") ?? "").slice(0, 100),
    sort: sort && sortable.includes(sort) ? sort : undefined,
    order: params.get("order") === "desc" ? "desc" : "asc",
    filters: Object.fromEntries(filters.flatMap((key) => (params.get(key) ? [[key, params.get(key)!]] : []))),
  };
}

/** Query params understood by both the URL and the list endpoints. Defaults are left out. */
export function toParams({ page, perPage, search, sort, order, filters }: TableQuery) {
  return {
    ...(page > 1 && { page }),
    ...(perPage !== PAGE_SIZES[0] && { perPage }),
    ...(search && { search }),
    ...(sort && { sort, order }),
    ...filters,
  };
}

export function useTableQuery(options: Options) {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash);

  /** Changes other than the page go back to page 1. `replace` skips a new history entry. */
  const setQuery = (patch: Partial<TableQuery>, { replace = false } = {}) => {
    // Read the live hash: a debounced caller may hold an older render's closure.
    const current = window.location.hash;
    const params = toParams({ ...parse(current, options), page: 1, ...patch });
    const search = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
    const next = current.split("?")[0] + (search ? `?${search}` : "");
    if (replace) window.location.replace(next);
    else window.location.hash = next;
  };

  return [parse(hash, options), setQuery] as const;
}

/**
 * Steps back to a page that exists, e.g. after the last item of the last page was deleted.
 * Pass `undefined` while `totalPages` is not known yet.
 */
export function useClampPage(
  totalPages: number | undefined,
  page: number,
  setQuery: ReturnType<typeof useTableQuery>[1],
) {
  useEffect(() => {
    if (totalPages !== undefined && page > Math.max(totalPages, 1)) {
      setQuery({ page: Math.max(totalPages, 1) }, { replace: true });
    }
  }, [totalPages, page, setQuery]);
}
