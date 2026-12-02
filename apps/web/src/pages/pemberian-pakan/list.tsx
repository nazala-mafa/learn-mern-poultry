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
      header: "Tanggal",
      size: 160,
      meta: { label: "Tanggal" },
      cell: ({ row }) => dateLabel(row.original.tanggal),
    },
    {
      accessorKey: "kandang",
      header: "Kandang",
      size: 160,
      meta: { label: "Kandang", filterKey: "kandangId", filterOptions: options(kandang.data?.data) },
    },
    {
      accessorKey: "jenisPakan",
      header: "Jenis Pakan",
      meta: { label: "Jenis Pakan", filterKey: "jenisPakanId", filterOptions: options(jenisPakan.data?.data) },
    },
    { id: "pencatat", header: "Pencatat", meta: { label: "Pencatat" }, cell: ({ row }) => row.original.pencatat ?? "–" },
    { id: "pelaksana", header: "Pelaksana", meta: { label: "Pelaksana" }, cell: ({ row }) => row.original.pelaksana ?? "–" },
    numberColumn("umurAyam", "Umur Ayam"),
    numberColumn("jumlahAyam", "Jumlah Ayam"),
    numberColumn("pemberianKg", "Pemberian (Kg)"),
    numberColumn("sisaKg", "Sisa (Kg)"),
    numberColumn("konsumsiKg", "Konsumsi (Kg)"),
    numberColumn("perEkorRealisasi", "Per Ekor Realisasi (g)"),
    numberColumn("perEkorStandar", "Per Ekor Standar (g)"),
    // Realised consumption per kandang is the consumption itself, shown again beside its standard.
    { ...numberColumn("konsumsiKg", "Per Kandang Realisasi (Kg)"), id: "perKandangRealisasi" },
    numberColumn("perKandangStandarKg", "Per Kandang Standar (Kg)"),
  ];

  const dateFilter = (key: "dateStart" | "dateEnd", label: string) => (
    <label className="text-muted-foreground flex items-center gap-2 text-sm">
      {label}
      <Input
        type="date"
        className="w-40"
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
          <CardTitle>Pemberian Pakan</CardTitle>
          <CardDescription>Perhitungan, pemberian, sisa, dan rekap pakan harian per kandang.</CardDescription>
        </div>
        <Button asChild>
          <a href={`${LIST_HREF}/baru`}>
            <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
            Tambah Perhitungan
          </a>
        </Button>
      </CardHeader>
      <CardContent className="grid min-w-0 gap-3">
        <div className="flex flex-wrap gap-3">
          {dateFilter("dateStart", "Dari")}
          {dateFilter("dateEnd", "Sampai")}
        </div>
        <DataTable
          columns={columns}
          data={list.data?.data ?? []}
          total={list.data?.meta.total ?? 0}
          query={query}
          onQueryChange={setQuery}
          frozenColumns={["tanggal", "kandang"]}
          isLoading={list.isLoading}
          emptyMessage={list.isError ? "Gagal memuat pemberian pakan." : "Belum ada data pakan."}
          actions={(row) => {
            const name = `${row.kandang} ${dateLabel(row.tanggal)}`;
            return (
              <>
                <Button size="icon-sm" variant="ghost" asChild>
                  <a href={`${LIST_HREF}/${row.id}/perhitungan`} aria-label={`Edit perhitungan ${name}`} title="Edit perhitungan">
                    <HugeiconsIcon icon={CalculateIcon} strokeWidth={2} />
                  </a>
                </Button>
                <Button size="icon-sm" variant="ghost" asChild>
                  <a href={`${LIST_HREF}/${row.id}/pemberian`} aria-label={`Edit pemberian pakan ${name}`} title="Edit pemberian & sisa pakan">
                    <HugeiconsIcon icon={PackageIcon} strokeWidth={2} />
                  </a>
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label={`Hapus ${name}`} title="Hapus" onClick={() => removing.open(row)}>
                  <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
                </Button>
              </>
            );
          }}
        />
      </CardContent>
      {removing.state?.item && (
        <SaveModal
          queryKey="pakan"
          destructive
          title="Hapus data pakan?"
          description={`${removing.state.item.kandang}, ${dateLabel(removing.state.item.tanggal)}. Perhitungan beserta sisa pakannya ikut terhapus.`}
          successMessage="Data pakan dihapus"
          save={() => api.delete(`/pemberian-pakan/${removing.state?.item?.id}`)}
          onClose={removing.close}
        />
      )}
    </Card>
  );
}
