import type { ColumnDef } from "@tanstack/react-table";
import { Add01Icon, PencilEdit02Icon, ViewIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Kandang } from "@/lib/api";
import { useKandangList, useStrains } from "@/lib/queries";
import { toParams, useClampPage, useTableQuery } from "@/lib/table-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/data-table";
import { KandangForm } from "./kandang-form";
import { formatNumber, useModal } from "./shared";

const tableOptions = { sortable: ["strain", "nama", "kapasitas"], filters: ["strainId"] };

export function KandangListPage() {
  const [query, setQuery] = useTableQuery(tableOptions);
  const kandang = useKandangList({ ...toParams(query), page: query.page, perPage: query.perPage });
  const strains = useStrains();
  const form = useModal<Kandang>();

  useClampPage(kandang.isPlaceholderData ? undefined : kandang.data?.meta.totalPages, query.page, setQuery);

  const columns: ColumnDef<Kandang>[] = [
    {
      id: "strain",
      accessorFn: (k) => k.strain.name,
      header: "Strain",
      meta: {
        label: "Strain",
        filterKey: "strainId",
        filterOptions: strains.data?.data.map((s) => ({ value: String(s.id), label: s.name })) ?? [],
      },
    },
    { accessorKey: "nama", header: "Nama Kandang", meta: { label: "Nama Kandang" } },
    {
      accessorKey: "kapasitas",
      header: "Kapasitas Kandang",
      meta: { label: "Kapasitas Kandang" },
      cell: ({ row }) => formatNumber(row.original.kapasitas),
    },
  ];

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle>Kandang</CardTitle>
          <CardDescription>Kelola kandang beserta flock dan pipanya.</CardDescription>
        </div>
        <Button onClick={() => form.open()}>
          <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
          Tambah Kandang
        </Button>
      </CardHeader>
      <CardContent className="min-w-0">
        <DataTable
          columns={columns}
          data={kandang.data?.data ?? []}
          total={kandang.data?.meta.total ?? 0}
          query={query}
          onQueryChange={setQuery}
          isLoading={kandang.isLoading}
          emptyMessage={kandang.isError ? "Gagal memuat kandang." : "Belum ada kandang."}
          actions={(k) => (
            <>
              <Button size="icon-sm" variant="ghost" asChild>
                <a href={`#/master-kandang/kandang/${k.id}`} aria-label={`Detail ${k.nama}`} title="Detail">
                  <HugeiconsIcon icon={ViewIcon} strokeWidth={2} />
                </a>
              </Button>
              <Button size="icon-sm" variant="ghost" aria-label={`Edit ${k.nama}`} title="Edit" onClick={() => form.open(k)}>
                <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
              </Button>
            </>
          )}
        />
      </CardContent>
      {form.state && <KandangForm kandang={form.state.item} onClose={form.close} />}
    </Card>
  );
}
