import { useCan } from "@/lib/permissions";
import type { ColumnDef } from "@tanstack/react-table";
import { Add01Icon, CalculateIcon, Delete02Icon, PackageIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api, type Master, type PakanRow } from "@/lib/api";
import { useKandangList, useMasterList, usePakanList } from "@/lib/queries";
import { toParams, useClampPage, useTableQuery } from "@/lib/table-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/data-table";
import { SaveModal, useModal } from "../master-kandang/kandang/shared";
import { dateLabel, formatKg, LIST_HREF } from "./shared";
import { t } from "@/lib/i18n";

const tableOptions = {
  sortable: ["tanggal", "kandang", "jenisPakan"],
  filters: ["kandangId", "jenisPakanId", "dateStart", "dateEnd"],
};

type NumberKey = "umurAyam" | "jumlahAyam" | "pemberianKg" | "sisaKg" | "konsumsiKg" | "perEkorRealisasi" | "perEkorStandar" | "perKandangStandarKg";

/** A right-aligned number column; the server cannot sort by these. */
const numberColumn = (key: NumberKey, label: string): ColumnDef<PakanRow> => ({
  id: key,
  header: () => <div className="text-right">{label}</div>,
  meta: { label },
  cell: ({ row }) => <div className="text-right tabular-nums">{formatKg(row.original[key])}</div>,
});

export function PakanListPage() {
  const can = useCan();
  const canUpdate = can("pakan.update");
  const canDelete = can("pakan.delete");
  const [query, setQuery] = useTableQuery(tableOptions);
  const list = usePakanList({ ...toParams(query), page: query.page, perPage: query.perPage });
  const kandang = useKandangList({});
  const jenisPakan = useMasterList<Master>("jenis-pakan", {});
  const removing = useModal<PakanRow>();

  useClampPage(list.isPlaceholderData ? undefined : list.data?.meta.totalPages, query.page, setQuery);

  const options = (items: { id: number; nama: string }[] = []) => items.map((i) => ({ value: String(i.id), label: i.nama }));

  const columns: ColumnDef<PakanRow>[] = [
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
      meta: { label: t.nav.kandang, filterKey: "kandangId", filterOptions: options(kandang.data?.data) },
    },
    {
      accessorKey: "jenisPakan",
      header: t.nav.feedType,
      meta: { label: t.nav.feedType, filterKey: "jenisPakanId", filterOptions: options(jenisPakan.data?.data) },
    },
    { id: "pencatat", header: t.feeding.recorder, meta: { label: t.feeding.recorder }, cell: ({ row }) => row.original.pencatat ?? "–" },
    { id: "pelaksana", header: t.feeding.executor, meta: { label: t.feeding.executor }, cell: ({ row }) => row.original.pelaksana ?? "–" },
    numberColumn("umurAyam", t.feeding.age),
    numberColumn("jumlahAyam", t.feeding.chickens),
    numberColumn("pemberianKg", t.feeding.givenKg),
    numberColumn("sisaKg", t.feeding.leftoverKg),
    numberColumn("konsumsiKg", t.feeding.consumptionKg),
    numberColumn("perEkorRealisasi", t.feeding.perHeadActual),
    numberColumn("perEkorStandar", t.feeding.perHeadStandard),
    // Realised consumption per kandang is the consumption itself, shown again beside its standard.
    { ...numberColumn("konsumsiKg", t.feeding.perKandangActual), id: "perKandangRealisasi" },
    numberColumn("perKandangStandarKg", t.feeding.perKandangStandard),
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
          <CardTitle>{t.nav.feeding}</CardTitle>
          <CardDescription>{t.feeding.description}</CardDescription>
        </div>
        {can("pakan.create") && (
          <Button asChild>
            <a href={`${LIST_HREF}/baru`}>
              <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
              {t.feeding.addCalculation}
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
          emptyMessage={list.isError ? t.feeding.loadFailed : t.feeding.empty}
          actions={canUpdate || canDelete ? (row) => {
            const name = `${row.kandang} ${dateLabel(row.tanggal)}`;
            return (
              <>
                {canUpdate && <>
                <Button size="icon-sm" variant="ghost" asChild>
                  <a href={`${LIST_HREF}/${row.id}/perhitungan`} aria-label={t.feeding.editCalculationName(name)} title={t.feeding.editCalculation}>
                    <HugeiconsIcon icon={CalculateIcon} strokeWidth={2} />
                  </a>
                </Button>
                <Button size="icon-sm" variant="ghost" asChild>
                  <a href={`${LIST_HREF}/${row.id}/pemberian`} aria-label={t.feeding.editFeedingName(name)} title={t.feeding.editFeeding}>
                    <HugeiconsIcon icon={PackageIcon} strokeWidth={2} />
                  </a>
                </Button>
                </>}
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
          queryKey="pakan"
          destructive
          title={t.feeding.deleteTitle}
          description={t.feeding.deleteDescription(removing.state.item.kandang, dateLabel(removing.state.item.tanggal))}
          successMessage={t.feeding.deleted}
          save={() => api.delete(`/pemberian-pakan/${removing.state?.item?.id}`)}
          onClose={removing.close}
        />
      )}
    </Card>
  );
}
