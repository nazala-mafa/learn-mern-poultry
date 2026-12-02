import type { ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, type ListResponse } from "@/lib/api";
import { useKandangList } from "@/lib/queries";
import { toParams, useClampPage, useTableQuery } from "@/lib/table-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/data-table";
import { dateLabel, formatKg } from "../pemberian-pakan/shared";
import { t } from "@/lib/i18n";

// Every query of this menu group starts with "populasi": one record changes the others.
export const QUERY_KEY = "populasi";

export const usePopulasiGet = <T,>(url: string, enabled = true) =>
  useQuery({
    enabled,
    queryKey: [QUERY_KEY, url],
    queryFn: async () => (await api.get<T>(url)).data,
    // A background refetch must not replace what the user is typing.
    refetchOnWindowFocus: false,
  });

type Base = { tanggal: string; kandang: string };

export const dateColumn = <T extends Base>(): ColumnDef<T> => ({
  id: "tanggal",
  header: t.common.date,
  size: 160,
  meta: { label: t.common.date },
  cell: ({ row }) => dateLabel(row.original.tanggal),
});

export const textColumn = <T,>(id: string, label: string, value: (row: T) => ReactNode): ColumnDef<T> => ({
  id,
  header: label,
  meta: { label },
  cell: ({ row }) => value(row.original) ?? "–",
});

export const numberColumn = <T,>(id: string, label: string, value: (row: T) => number | null, suffix = ""): ColumnDef<T> => ({
  id,
  header: () => <div className="text-right">{label}</div>,
  meta: { label },
  cell: ({ row }) => {
    const n = value(row.original);
    return (
      <div className="text-right tabular-nums">
        {formatKg(n)}
        {n !== null && suffix}
      </div>
    );
  },
});

/** Datatable of one resource with the kandang and date range filters. */
export function ListCard<T extends Base>({
  url,
  title,
  description,
  columns,
  actions,
  button,
  children,
}: {
  url: string;
  title: string;
  description: string;
  columns: ColumnDef<T>[];
  actions?: (row: T) => ReactNode;
  button?: ReactNode;
  children?: ReactNode;
}) {
  const [query, setQuery] = useTableQuery({ sortable: [], filters: ["kandangId", "dateStart", "dateEnd"] });
  const params = { ...toParams(query), page: query.page, perPage: query.perPage };
  const list = useQuery({
    queryKey: [QUERY_KEY, url, params],
    queryFn: async () => (await api.get<ListResponse<T, { total: number }>>(url, { params })).data,
    placeholderData: keepPreviousData,
  });
  const kandang = useKandangList({});
  useClampPage(list.isPlaceholderData ? undefined : list.data?.meta.totalPages, query.page, setQuery);

  const kandangColumn: ColumnDef<T> = {
    id: "kandang",
    header: t.nav.kandang,
    size: 160,
    meta: {
      label: t.nav.kandang,
      filterKey: "kandangId",
      filterOptions: (kandang.data?.data ?? []).map((k) => ({ value: String(k.id), label: k.nama })),
    },
    cell: ({ row }) => row.original.kandang,
  };

  const dateFilter = (key: "dateStart" | "dateEnd", label: string) => (
    <label className="text-muted-foreground flex min-w-0 flex-col gap-1 text-sm sm:flex-row sm:items-center sm:gap-2">
      {label}
      <Input
        type="date"
        className="w-full sm:w-40"
        value={query.filters[key] ?? ""}
        onChange={(e) => {
          const filters = { ...query.filters, [key]: e.target.value };
          if (!e.target.value) delete filters[key];
          setQuery({ filters });
        }}
      />
    </label>
  );

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {button}
      </CardHeader>
      <CardContent className="grid min-w-0 gap-3">
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
          {dateFilter("dateStart", t.feeding.from)}
          {dateFilter("dateEnd", t.feeding.to)}
        </div>
        <DataTable
          columns={[columns[0], kandangColumn, ...columns.slice(1)]}
          data={list.data?.data ?? []}
          total={list.data?.meta.total ?? 0}
          query={query}
          onQueryChange={setQuery}
          frozenColumns={["tanggal", "kandang"]}
          isLoading={list.isLoading}
          emptyMessage={list.isError ? t.common.loadFailed : t.common.noData}
          actions={actions}
        />
      </CardContent>
      {children}
    </Card>
  );
}
