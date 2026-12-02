import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Add01Icon, Calendar03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { TreatmentBulan } from "@/lib/api";
import { useKandangList, useTreatmentList } from "@/lib/queries";
import { toParams, useClampPage, useTableQuery } from "@/lib/table-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DataTable } from "@/components/data-table";
import { FormField, FormModal } from "@/components/form-modal";
import { monthLabel, today } from "./month";

const tableOptions = { sortable: ["bulan", "kandang", "total"], filters: ["kandangId"] };

const calendarHref = (kandangId: number | string, bulan: string) => `#/treatment/${kandangId}/${bulan}`;

/** Picks the kandang and month of a new schedule, then opens its calendar. */
function NewScheduleModal({ kandang, onClose }: { kandang: { id: number; nama: string }[]; onClose: () => void }) {
  const [kandangId, setKandangId] = useState("");
  const [bulan, setBulan] = useState(today().slice(0, 7));

  return (
    <FormModal
      open
      onOpenChange={(open) => !open && onClose()}
      title="Tambah Treatment"
      description="Pilih kandang dan bulan, lalu isi jadwalnya di kalender."
      submitLabel="Buka Kalender"
      onSubmit={() => {
        if (kandangId) window.location.hash = calendarHref(kandangId, bulan);
      }}
    >
      <FormField label="Kandang" htmlFor="kandang">
        <Select value={kandangId} onValueChange={setKandangId} required>
          <SelectTrigger id="kandang" className="w-full">
            <SelectValue placeholder="Pilih kandang" />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectGroup>
              {kandang.map((k) => (
                <SelectItem key={k.id} value={String(k.id)}>
                  {k.nama}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </FormField>
      <FormField label="Bulan" htmlFor="bulan">
        <Input id="bulan" type="month" required pattern="\d{4}-\d{2}" value={bulan} onChange={(e) => setBulan(e.target.value)} />
      </FormField>
    </FormModal>
  );
}

export function TreatmentListPage() {
  const [query, setQuery] = useTableQuery(tableOptions);
  const list = useTreatmentList({ ...toParams(query), page: query.page, perPage: query.perPage });
  const kandang = useKandangList({});
  const [adding, setAdding] = useState(false);

  useClampPage(list.isPlaceholderData ? undefined : list.data?.meta.totalPages, query.page, setQuery);

  const columns: ColumnDef<TreatmentBulan>[] = [
    {
      accessorKey: "bulan",
      header: "Bulan",
      meta: { label: "Bulan" },
      cell: ({ row }) => monthLabel(row.original.bulan),
    },
    {
      accessorKey: "kandang",
      header: "Kandang",
      meta: {
        label: "Kandang",
        filterKey: "kandangId",
        filterOptions: kandang.data?.data.map((k) => ({ value: String(k.id), label: k.nama })) ?? [],
      },
    },
    { accessorKey: "total", header: "Treatment Terjadwal", meta: { label: "Treatment Terjadwal" } },
    {
      id: "selesai",
      header: "Selesai",
      meta: { label: "Selesai" },
      cell: ({ row }) => `${row.original.selesai} / ${row.original.total}`,
    },
  ];

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle>Treatment</CardTitle>
          <CardDescription>Jadwal dan pelaksanaan treatment per bulan.</CardDescription>
        </div>
        <Button onClick={() => setAdding(true)}>
          <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
          Tambah Treatment
        </Button>
      </CardHeader>
      <CardContent className="min-w-0">
        <DataTable
          columns={columns}
          data={list.data?.data ?? []}
          total={list.data?.meta.total ?? 0}
          query={query}
          onQueryChange={setQuery}
          isLoading={list.isLoading}
          emptyMessage={list.isError ? "Gagal memuat treatment." : "Belum ada treatment."}
          actions={(row) => (
            <Button size="icon-sm" variant="ghost" asChild>
              <a
                href={calendarHref(row.kandangId, row.bulan)}
                aria-label={`Kalender ${row.kandang} ${monthLabel(row.bulan)}`}
                title="Kalender"
              >
                <HugeiconsIcon icon={Calendar03Icon} strokeWidth={2} />
              </a>
            </Button>
          )}
        />
      </CardContent>
      {adding && <NewScheduleModal kandang={kandang.data?.data ?? []} onClose={() => setAdding(false)} />}
    </Card>
  );
}
