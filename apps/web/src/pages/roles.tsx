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

const columns: ColumnDef<Role>[] = [
  {
    accessorKey: "name",
    header: "Name",
    meta: { label: "Name" },
    size: 200,
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
  },
  { accessorKey: "code", header: "Code", meta: { label: "Code" } },
  {
    id: "description",
    accessorFn: (r) => r.description ?? "",
    header: "Description",
    meta: { label: "Description" },
    enableSorting: false,
    cell: ({ row }) => row.original.description ?? "—",
  },
  {
    id: "permissionCount",
    accessorFn: (r) => r.permissions.length,
    header: "Permissions",
    meta: { label: "Permissions" },
    cell: ({ row }) => <span className="tabular-nums">{row.original.permissions.length}</span>,
  },
];

const tableOptions = { sortable: ["name", "code", "permissionCount"], filters: ["permission"] };

/** The role's permissions under their group; codes are shown until the names are loaded. */
function groupPermissions(codes: string[], permissions: Permission[]) {
  const groups = new Map<string, { code: string; name: string }[]>();
  for (const code of codes) {
    const permission = permissions.find((p) => p.code === code);
    const group = permission?.group ?? "Other";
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
        <CardTitle>Roles</CardTitle>
        <CardDescription>View roles and the access each one grants.</CardDescription>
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
          emptyMessage={roles.isError ? "Failed to load roles." : "No roles found."}
          actions={(role) => (
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`View ${role.name}`}
              title="View"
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
                <DialogDescription>{viewing.description ?? "Role detail"}</DialogDescription>
              </DialogHeader>
              <dl className="grid gap-4 text-sm">
                <div className="grid gap-1">
                  <dt className="text-muted-foreground">Code</dt>
                  <dd>{viewing.code}</dd>
                </div>
                <div className="grid gap-2">
                  <dt className="text-muted-foreground">Permissions ({viewing.permissions.length})</dt>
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
