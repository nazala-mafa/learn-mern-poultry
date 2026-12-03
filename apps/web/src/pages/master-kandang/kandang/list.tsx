import { useCan } from "@/lib/permissions";
import type { ColumnDef } from "@tanstack/react-table";
import { Add01Icon, Delete02Icon, PencilEdit02Icon, ViewIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Kandang } from "@/lib/api";
import { useKandangList, useStrains } from "@/lib/queries";
import { toParams, useClampPage, useTableQuery } from "@/lib/table-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/data-table";
import { DeleteKandang } from "./delete-kandang";
import { KandangForm } from "./kandang-form";
import { formatNumber, useModal } from "./shared";
import { t } from "@/lib/i18n";

const tableOptions = { sortable: ["strain", "nama", "kapasitas"], filters: ["strainId"] };

export function KandangListPage() {
  const can = useCan();
  const [query, setQuery] = useTableQuery(tableOptions);
  const kandang = useKandangList({ ...toParams(query), page: query.page, perPage: query.perPage });
  const strains = useStrains();
  const form = useModal<Kandang>();
  const remove = useModal<Kandang>();

  useClampPage(kandang.isPlaceholderData ? undefined : kandang.data?.meta.totalPages, query.page, setQuery);

  const columns: ColumnDef<Kandang>[] = [
    {
      id: "strain",
      accessorFn: (k) => k.strain.name,
      header: t.kandang.strain,
      meta: {
        label: t.kandang.strain,
        filterKey: "strainId",
        filterOptions: strains.data?.data.map((s) => ({ value: String(s.id), label: s.name })) ?? [],
      },
    },
    { accessorKey: "nama", header: t.kandang.name, meta: { label: t.kandang.name } },
    {
      accessorKey: "kapasitas",
      header: t.kandang.capacity,
      meta: { label: t.kandang.capacity },
      cell: ({ row }) => formatNumber(row.original.kapasitas),
    },
  ];

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle>{t.nav.kandang}</CardTitle>
          <CardDescription>{t.kandang.description}</CardDescription>
        </div>
        {can("kandang.create") && (
          <Button onClick={() => form.open()}>
            <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
            {t.common.add(t.nav.kandang)}
          </Button>
        )}
      </CardHeader>
      <CardContent className="min-w-0">
        <DataTable
          columns={columns}
          data={kandang.data?.data ?? []}
          total={kandang.data?.meta.total ?? 0}
          query={query}
          onQueryChange={setQuery}
          isLoading={kandang.isLoading}
          emptyMessage={kandang.isError ? t.kandang.loadFailed : t.kandang.empty}
          actions={(k) => (
            <>
              <Button size="icon-sm" variant="ghost" asChild>
                <a href={`#/master-kandang/kandang/${k.id}`} aria-label={t.common.detailName(k.nama)} title={t.common.detail}>
                  <HugeiconsIcon icon={ViewIcon} strokeWidth={2} />
                </a>
              </Button>
              {can("kandang.update") && <Button size="icon-sm" variant="ghost" aria-label={t.common.editName(k.nama)} title={t.common.edit} onClick={() => form.open(k)}>
                <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
              </Button>}
              {can("kandang.delete") && <Button size="icon-sm" variant="destructive" aria-label={t.common.deleteName(k.nama)} title={t.common.delete} onClick={() => remove.open(k)}>
                <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
              </Button>}
            </>
          )}
        />
      </CardContent>
      {form.state && <KandangForm kandang={form.state.item} onClose={form.close} />}
      {remove.state?.item && <DeleteKandang kandang={remove.state.item} onClose={remove.close} />}
    </Card>
  );
}
