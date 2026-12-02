import { useCan } from "@/lib/permissions";
import type { ColumnDef } from "@tanstack/react-table";
import { Add01Icon, Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api, type TelurRow } from "@/lib/api";
import { useKandangList, useTelurList } from "@/lib/queries";
import { toParams, useClampPage, useTableQuery } from "@/lib/table-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/data-table";
import { SaveModal, useModal } from "../master-kandang/kandang/shared";
import { dateLabel, formatKg } from "../pemberian-pakan/shared";
import { t } from "@/lib/i18n";

export const LIST_HREF = "#/produksi-telur";

const tableOptions = {
  sortable: ["tanggal", "kandang"],
  filters: ["kandangId", "dateStart", "dateEnd"],
};

type NumberKey = Exclude<keyof TelurRow, "id" | "tanggal" | "kandangId" | "kandang" | "pencatat">;

/** A right-aligned number column; the server cannot sort by these. */
const numberColumn = (key: NumberKey, label: string, suffix = ""): ColumnDef<TelurRow> => ({
  id: key,
  header: () => <div className="text-right">{label}</div>,
  meta: { label },
  cell: ({ row }) => {
    const value = row.original[key];
    return (
      <div className="text-right tabular-nums">
        {formatKg(value)}
        {value !== null && suffix}
      </div>
    );
  },
});

export function TelurListPage() {
  const can = useCan();
  const canUpdate = can("telur.update");
  const canDelete = can("telur.delete");
  const [query, setQuery] = useTableQuery(tableOptions);
  const list = useTelurList({ ...toParams(query), page: query.page, perPage: query.perPage });
  const kandang = useKandangList({});
  const removing = useModal<TelurRow>();

  useClampPage(list.isPlaceholderData ? undefined : list.data?.meta.totalPages, query.page, setQuery);

  const columns: ColumnDef<TelurRow>[] = [
    {
      accessorKey: "tanggal",
      header: t.common.date,
      size: 160,
      meta: { label: t.common.date },
      cell: ({ row }) => dateLabel(row.original.tanggal),
    },
    {
      accessorKey: "kandang",
      header: t.nav.kandang,
      size: 160,
      meta: {
        label: t.nav.kandang,
        filterKey: "kandangId",
        filterOptions: (kandang.data?.data ?? []).map((k) => ({ value: String(k.id), label: k.nama })),
      },
    },
    { id: "pencatat", header: t.feeding.recorder, meta: { label: t.feeding.recorder }, cell: ({ row }) => row.original.pencatat ?? "–" },
    numberColumn("umurAyam", t.feeding.age),
    numberColumn("jumlahAyamPengadaan", t.eggs.procured),
    numberColumn("jumlahAyam", t.feeding.chickens),
    numberColumn("jumlahBagus", t.eggs.goodCount),
    numberColumn("jumlahPutih", t.eggs.whiteCount),
    numberColumn("jumlahReject", t.eggs.rejectCount),
    numberColumn("totalButir", t.eggs.totalCount),
    numberColumn("beratBagus", t.eggs.goodKg),
    numberColumn("beratPutih", t.eggs.whiteKg),
    numberColumn("beratReject", t.eggs.rejectKg),
    numberColumn("totalBerat", t.eggs.totalKg),
    numberColumn("hhp", "HHP", "%"),
    numberColumn("hdp", "HDP", "%"),
    numberColumn("fcr", "FCR"),
    numberColumn("eggWeight", "Egg Weight"),
    numberColumn("eggMass", "Egg Mass"),
  ];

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
          <CardTitle>{t.nav.eggs}</CardTitle>
          <CardDescription>{t.eggs.description}</CardDescription>
        </div>
        {can("telur.create") && (
          <Button asChild>
            <a href={`${LIST_HREF}/baru`}>
              <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
              {t.eggs.add}
            </a>
          </Button>
        )}
      </CardHeader>
      <CardContent className="grid min-w-0 gap-3">
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
          {dateFilter("dateStart", t.feeding.from)}
          {dateFilter("dateEnd", t.feeding.to)}
        </div>
        <DataTable
          columns={columns}
          data={list.data?.data ?? []}
          total={list.data?.meta.total ?? 0}
          query={query}
          onQueryChange={setQuery}
          frozenColumns={["tanggal", "kandang"]}
          isLoading={list.isLoading}
          emptyMessage={list.isError ? t.common.loadFailed : t.common.noData}
          actions={canUpdate || canDelete ? (row) => {
            const name = `${row.kandang} ${dateLabel(row.tanggal)}`;
            return (
              <>
                {canUpdate && <Button size="icon-sm" variant="ghost" asChild>
                  <a href={`${LIST_HREF}/${row.id}`} aria-label={t.common.editName(name)} title={t.common.edit}>
                    <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
                  </a>
                </Button>}
                {canDelete && <Button size="icon-sm" variant="ghost" aria-label={t.common.deleteName(name)} title={t.common.delete} onClick={() => removing.open(row)}>
                  <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
                </Button>}
              </>
            );
          } : undefined}
        />
      </CardContent>
      {removing.state?.item && (
        <SaveModal
          queryKey="telur"
          destructive
          title={t.eggs.deleteTitle}
          description={t.common.deleteConfirm(`${removing.state.item.kandang} ${dateLabel(removing.state.item.tanggal)}`)}
          successMessage={t.common.deleted}
          save={() => api.delete(`/produksi-telur/${removing.state?.item?.id}`)}
          onClose={removing.close}
        />
      )}
    </Card>
  );
}
