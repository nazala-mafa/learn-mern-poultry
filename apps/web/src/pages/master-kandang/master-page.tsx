import { useCan } from "@/lib/permissions";
import type { ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Add01Icon, Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api, type Master } from "@/lib/api";
import { useMasterList } from "@/lib/queries";
import { toParams, useClampPage, useTableQuery } from "@/lib/table-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/data-table";
import { SaveModal, useModal } from "./kandang/shared";
import { t } from "@/lib/i18n";

type MasterPageProps<TItem extends Master> = {
  /** API path and query key, e.g. `jenis-pakan`. */
  resource: string;
  title: string;
  description: string;
  columns: ColumnDef<TItem>[];
  tableOptions: Parameters<typeof useTableQuery>[0];
  rowActions?: (item: TItem) => ReactNode;
  /** The add/edit modal; `item` is null when adding. */
  form: (item: TItem | null, onClose: () => void) => ReactNode;
};

/** Index page of a master data menu: table, add, edit, and delete. */
export function MasterPage<TItem extends Master>({
  resource,
  title,
  description,
  columns,
  tableOptions,
  rowActions,
  form,
}: MasterPageProps<TItem>) {
  const can = useCan();
  const canUpdate = can("master.update");
  const canDelete = can("master.delete");
  const [query, setQuery] = useTableQuery(tableOptions);
  const list = useMasterList<TItem>(resource, { ...toParams(query), page: query.page, perPage: query.perPage });
  const editor = useModal<TItem>();
  const remover = useModal<TItem>();
  const deleting = remover.state?.item;

  useClampPage(list.isPlaceholderData ? undefined : list.data?.meta.totalPages, query.page, setQuery);

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {can("master.create") && (
          <Button onClick={() => editor.open()}>
            <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
            {t.common.add(title)}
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
          frozenColumns={["nama"]}
          isLoading={list.isLoading}
          emptyMessage={list.isError ? t.common.loadFailed : t.common.noData}
          actions={canUpdate || canDelete || rowActions ? (item) => (
            <>
              {rowActions?.(item)}
              {canUpdate && <Button size="icon-sm" variant="ghost" aria-label={t.common.editName(item.nama)} title={t.common.edit} onClick={() => editor.open(item)}>
                <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
              </Button>}
              {canDelete && <Button size="icon-sm" variant="destructive" aria-label={t.common.deleteName(item.nama)} title={t.common.delete} onClick={() => remover.open(item)}>
                <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
              </Button>}
            </>
          ) : undefined}
        />
      </CardContent>
      {editor.state && form(editor.state.item, editor.close)}
      {deleting && (
        <SaveModal
          queryKey={resource}
          destructive
          onClose={remover.close}
          title={t.common.deleteName(title)}
          description={t.common.deleteConfirm(deleting.nama)}
          successMessage={t.common.deleted}
          save={() => api.delete(`/master-kandang/${resource}/${deleting.id}`)}
        />
      )}
    </Card>
  );
}
