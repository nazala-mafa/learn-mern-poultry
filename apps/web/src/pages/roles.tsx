import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ViewIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Permission, Role } from "@/lib/api";
import { usePermissions, useRoles } from "@/lib/queries";
import { toParams, useClampPage, useTableQuery } from "@/lib/table-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataTable } from "@/components/data-table";
import { t } from "@/lib/i18n";

const columns: ColumnDef<Role>[] = [
  {
    accessorKey: "name",
    header: t.common.name,
    meta: { label: t.common.name },
    size: 200,
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
  },
  { accessorKey: "code", header: t.roles.code, meta: { label: t.roles.code } },
  {
    id: "description",
    accessorFn: (r) => r.description ?? "",
    header: t.roles.descriptionColumn,
    meta: { label: t.roles.descriptionColumn },
    enableSorting: false,
    cell: ({ row }) => row.original.description ?? "—",
  },
  {
    id: "permissionCount",
    accessorFn: (r) => r.permissions.length,
    header: t.roles.permissions,
    meta: { label: t.roles.permissions },
    cell: ({ row }) => <span className="tabular-nums">{row.original.permissions.length}</span>,
  },
];

const tableOptions = { sortable: ["name", "code", "permissionCount"], filters: ["permission"] };

/** The role's permissions under their group; codes are shown until the names are loaded. */
function groupPermissions(codes: string[], permissions: Permission[]) {
  const groups = new Map<string, { code: string; name: string }[]>();
  for (const code of codes) {
    const permission = permissions.find((p) => p.code === code);
    const group = permission?.group ?? t.roles.other;
    groups.set(group, [...(groups.get(group) ?? []), { code, name: permission?.name ?? code }]);
  }
  return [...groups];
}

export function RolesPage() {
  const [viewing, setViewing] = useState<Role | null>(null);
  const [query, setQuery] = useTableQuery(tableOptions);
  const roles = useRoles({ ...toParams(query), page: query.page, perPage: query.perPage });
  const permissions = usePermissions();

  useClampPage(roles.isPlaceholderData ? undefined : roles.data?.meta.totalPages, query.page, setQuery);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{t.nav.roles}</CardTitle>
        <CardDescription>{t.roles.description}</CardDescription>
      </CardHeader>
      <CardContent className="min-w-0">
        <DataTable
          columns={columns.map((c) =>
            c.id === "permissionCount"
              ? {
                  ...c,
                  meta: {
                    ...c.meta,
                    filterKey: "permission",
                    filterOptions: permissions.data?.map((p) => ({ value: p.code, label: p.name })) ?? [],
                  },
                }
              : c,
          )}
          data={roles.data?.data ?? []}
          total={roles.data?.meta.total ?? 0}
          query={query}
          onQueryChange={setQuery}
          isLoading={roles.isLoading}
          emptyMessage={roles.isError ? t.roles.loadFailed : t.roles.empty}
          actions={(role) => (
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={t.roles.viewName(role.name)}
              title={t.roles.view}
              onClick={() => setViewing(role)}
            >
              <HugeiconsIcon icon={ViewIcon} strokeWidth={2} />
            </Button>
          )}
        />
      </CardContent>

      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-h-[90svh] overflow-y-auto">
          {viewing ? (
            <>
              <DialogHeader>
                <DialogTitle>{viewing.name}</DialogTitle>
                <DialogDescription>{viewing.description ?? t.roles.detail}</DialogDescription>
              </DialogHeader>
              <dl className="grid gap-4 text-sm">
                <div className="grid gap-1">
                  <dt className="text-muted-foreground">{t.roles.code}</dt>
                  <dd>{viewing.code}</dd>
                </div>
                <div className="grid gap-2">
                  <dt className="text-muted-foreground">
                    {t.roles.permissions} ({viewing.permissions.length})
                  </dt>
                  <dd className="grid gap-3">
                    {groupPermissions(viewing.permissions, permissions.data ?? []).map(([group, items]) => (
                      <div key={group} className="grid gap-1">
                        <span className="font-medium">{group}</span>
                        <ul className="grid gap-1">
                          {items.map((item) => (
                            <li key={item.code} className="flex flex-wrap justify-between gap-2">
                              <span>{item.name}</span>
                              <code className="text-muted-foreground text-xs">{item.code}</code>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </dd>
                </div>
              </dl>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
