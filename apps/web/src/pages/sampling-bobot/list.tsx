import type { ReactNode } from "react";
import { useCan } from "@/lib/permissions";
import type { ColumnDef } from "@tanstack/react-table";
import { Add01Icon, Delete02Icon, PencilEdit02Icon, ViewIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api, type SamplingRow } from "@/lib/api";
import { useKandangList, useSampling, useSamplingList } from "@/lib/queries";
import { toParams, useClampPage, useTableQuery } from "@/lib/table-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/data-table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SaveModal, useModal } from "../master-kandang/kandang/shared";
import { dateLabel, formatKg, Message } from "../pemberian-pakan/shared";
import { t } from "@/lib/i18n";

export const LIST_HREF = "#/sampling-bobot-ayam";

const tableOptions = {
  sortable: ["tanggal", "kandang"],
  filters: ["kandangId", "dateStart", "dateEnd"],
};

const range = (min: number | null, max: number | null) => (min === null ? "–" : `${formatKg(min)} - ${formatKg(max)}`);

/** Uniformity from 80% up counts as good. */
function Uniformity({ value }: { value: number | null }) {
  if (value === null) return "–";
  return <span className={value >= 80 ? "text-emerald-600" : "text-amber-600"}>{formatKg(value)}%</span>;
}

/** A right-aligned column of computed values; the server cannot sort by these. */
const numberColumn = (id: string, label: string, cell: (row: SamplingRow) => ReactNode): ColumnDef<SamplingRow> => ({
  id,
  header: () => <div className="text-right">{label}</div>,
  meta: { label },
  cell: ({ row }) => <div className="text-right tabular-nums">{cell(row.original)}</div>,
});

/** Every figure of the record plus the weight of each bird. */
function DetailModal({ row, onClose }: { row: SamplingRow; onClose: () => void }) {
  const detail = useSampling(row.id);
  const title = t.common.detailName(`${row.kandang} ${dateLabel(row.tanggal)}`);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">{title}</DialogDescription>
        </DialogHeader>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        {[
          [t.feeding.recorder, row.pencatat ?? "–"],
          [t.feeding.ageWeeks, row.umurAyam],
          [t.feeding.chickens, formatKg(row.jumlahAyam)],
          [t.sampling.sampled, row.jumlahSampling],
          [t.sampling.standard, formatKg(row.standar)],
          [t.sampling.average, formatKg(row.rataRata)],
          [t.sampling.inRange, row.masukRange],
          ["Uniformity", <Uniformity value={row.uniformity} />],
        ].map(([label, value], i) => (
          <div key={i}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-1 text-sm">
        <span className="text-muted-foreground">{t.sampling.weights}</span>
        {detail.data ? (
          <ol className="grid max-h-48 grid-cols-4 gap-x-4 overflow-y-auto tabular-nums">
            {detail.data.bobot.map((b, i) => (
              <li key={i}>
                <span className="text-muted-foreground">{i + 1}.</span> {b.toLocaleString(t.locale, { maximumFractionDigits: 3 })}
              </li>
            ))}
          </ol>
        ) : (
          <Message>{detail.isError ? t.common.loadFailed : t.common.loading}</Message>
        )}
      </div>
      </DialogContent>
    </Dialog>
  );
}

export function SamplingListPage() {
  const can = useCan();
  const canUpdate = can("sampling.update");
  const canDelete = can("sampling.delete");
  const [query, setQuery] = useTableQuery(tableOptions);
  const list = useSamplingList({ ...toParams(query), page: query.page, perPage: query.perPage });
  const kandang = useKandangList({});
  const viewing = useModal<SamplingRow>();
  const removing = useModal<SamplingRow>();

  useClampPage(list.isPlaceholderData ? undefined : list.data?.meta.totalPages, query.page, setQuery);

  const columns: ColumnDef<SamplingRow>[] = [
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
    numberColumn("jumlahAyam", t.feeding.chickens, (r) => formatKg(r.jumlahAyam)),
    numberColumn("jumlahSampling", t.sampling.sampled, (r) => formatKg(r.jumlahSampling)),
    numberColumn("umurAyam", t.feeding.ageWeeks, (r) => r.umurAyam),
    numberColumn("standar", t.sampling.standard, (r) => formatKg(r.standar)),
    numberColumn("standarRange", t.sampling.standardRange, (r) => range(r.standarMin, r.standarMax)),
    numberColumn("rataRata", t.sampling.average, (r) => formatKg(r.rataRata)),
    numberColumn("range", t.sampling.sampleRange, (r) => range(r.rangeMin, r.rangeMax)),
    numberColumn("masukRange", t.sampling.inRange, (r) => formatKg(r.masukRange)),
    numberColumn("uniformity", "Uniformity", (r) => <Uniformity value={r.uniformity} />),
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
          <CardTitle>{t.sampling.title}</CardTitle>
          <CardDescription>{t.sampling.description}</CardDescription>
        </div>
        {can("sampling.create") && (
          <Button asChild>
            <a href={`${LIST_HREF}/baru`}>
              <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
              {t.sampling.add}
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
          actions={(row) => {
            const name = `${row.kandang} ${dateLabel(row.tanggal)}`;
            return (
              <>
                <Button size="icon-sm" variant="ghost" aria-label={t.common.detailName(name)} title={t.common.detail} onClick={() => viewing.open(row)}>
                  <HugeiconsIcon icon={ViewIcon} strokeWidth={2} />
                </Button>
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
          }}
        />
      </CardContent>
      {viewing.state?.item && <DetailModal row={viewing.state.item} onClose={viewing.close} />}
      {removing.state?.item && (
        <SaveModal
          queryKey="sampling"
          destructive
          title={t.sampling.deleteTitle}
          description={t.common.deleteConfirm(`${removing.state.item.kandang} ${dateLabel(removing.state.item.tanggal)}`)}
          successMessage={t.common.deleted}
          save={() => api.delete(`/sampling-bobot-ayam/${removing.state?.item?.id}`)}
          onClose={removing.close}
        />
      )}
    </Card>
  );
}
