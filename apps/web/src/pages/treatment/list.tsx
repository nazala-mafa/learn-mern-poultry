import { useCan } from "@/lib/permissions";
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
import { FormField, FormModal, NoOptions } from "@/components/form-modal";
import { monthLabel, today } from "./month";
import { t } from "@/lib/i18n";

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
      title={t.common.add(t.nav.treatment)}
      description={t.treatment.newDescription}
      submitLabel={t.treatment.openCalendar}
      onSubmit={() => {
        if (kandangId) window.location.hash = calendarHref(kandangId, bulan);
      }}
    >
      <FormField label={t.nav.kandang} htmlFor="kandang">
        <Select value={kandangId} onValueChange={setKandangId} required>
          <SelectTrigger id="kandang" className="w-full">
            <SelectValue placeholder={t.common.select(t.nav.kandang)} />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectGroup>
              {kandang.map((k) => (
                <SelectItem key={k.id} value={String(k.id)}>
                  {k.nama}
                </SelectItem>
              ))}
              {kandang.length === 0 && <NoOptions />}
            </SelectGroup>
          </SelectContent>
        </Select>
      </FormField>
      <FormField label={t.treatment.month} htmlFor="bulan">
        <Input id="bulan" type="month" required pattern="\d{4}-\d{2}" value={bulan} onChange={(e) => setBulan(e.target.value)} />
      </FormField>
    </FormModal>
  );
}

export function TreatmentListPage() {
  const can = useCan();
  const [query, setQuery] = useTableQuery(tableOptions);
  const list = useTreatmentList({ ...toParams(query), page: query.page, perPage: query.perPage });
  const kandang = useKandangList({});
  const [adding, setAdding] = useState(false);

  useClampPage(list.isPlaceholderData ? undefined : list.data?.meta.totalPages, query.page, setQuery);

  const columns: ColumnDef<TreatmentBulan>[] = [
    {
      accessorKey: "bulan",
      header: t.treatment.month,
      meta: { label: t.treatment.month },
      cell: ({ row }) => monthLabel(row.original.bulan),
    },
    {
      accessorKey: "kandang",
      header: t.nav.kandang,
      meta: {
        label: t.nav.kandang,
        filterKey: "kandangId",
        filterOptions: kandang.data?.data.map((k) => ({ value: String(k.id), label: k.nama })) ?? [],
      },
    },
    { accessorKey: "total", header: t.treatment.scheduled, meta: { label: t.treatment.scheduled } },
    {
      id: "selesai",
      header: t.treatment.done,
      meta: { label: t.treatment.done },
      cell: ({ row }) => `${row.original.selesai} / ${row.original.total}`,
    },
  ];

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle>{t.nav.treatment}</CardTitle>
          <CardDescription>{t.treatment.description}</CardDescription>
        </div>
        {can("treatment.create") && (
          <Button onClick={() => setAdding(true)}>
            <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
            {t.common.add(t.nav.treatment)}
          </Button>
        )}
      </CardHeader>
      <CardContent className="min-w-0">
        <DataTable
          columns={columns}
          data={list.data?.data ?? []}
          total={list.data?.meta.total ?? 0}
          query={query}
          onQueryChange={setQuery}
          isLoading={list.isLoading}
          emptyMessage={list.isError ? t.treatment.loadFailed : t.treatment.empty}
          actions={(row) => (
            <Button size="icon-sm" variant="ghost" asChild>
              <a
                href={calendarHref(row.kandangId, row.bulan)}
                aria-label={`${t.treatment.calendar} ${row.kandang} ${monthLabel(row.bulan)}`}
                title={t.treatment.calendar}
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
