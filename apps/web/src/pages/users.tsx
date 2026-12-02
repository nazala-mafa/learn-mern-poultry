import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import axios from "axios";
import { Add01Icon, Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toast } from "sonner";
import { api, uploadFile, type User } from "@/lib/api";
import { useRoles, useUsers } from "@/lib/queries";
import { toParams, useTableQuery } from "@/lib/table-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/data-table";
import { FormField, FormModal } from "@/components/form-modal";
import { Input } from "@/components/ui/input";

const errorMessage = (err: unknown, fallback: string) =>
  (axios.isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined) ?? fallback;

const columns: ColumnDef<User>[] = [
  {
    id: "name",
    accessorFn: (u) => u.name ?? "",
    header: "Name",
    meta: { label: "Name" },
    size: 220,
    cell: ({ row: { original: u } }) => (
      <div className="flex items-center gap-3">
        {u.avatarUri ? (
          <img src={u.avatarUri} alt="" className="size-8 shrink-0 rounded-full object-cover" />
        ) : (
          <div className="bg-muted size-8 shrink-0 rounded-full" />
        )}
        <span className="truncate font-medium">{u.name ?? "—"}</span>
      </div>
    ),
  },
  { accessorKey: "email", header: "Email", meta: { label: "Email" } },
  {
    id: "roles",
    accessorFn: (u) => u.roles.map((r) => r.name),
    header: "Roles",
    meta: { label: "Roles" },
    enableSorting: false,
    cell: ({ row: { original: u } }) => (
      <div className="flex gap-1">
        {u.roles.map((r) => (
          <span key={r.code} className="bg-secondary text-secondary-foreground rounded-md px-2 py-0.5 text-xs font-medium">
            {r.name}
          </span>
        ))}
      </div>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    meta: { label: "Created" },
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(),
  },
];

const tableOptions = { sortable: ["name", "email", "createdAt"], filters: ["role"] };

export function UsersPage() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [deleting, setDeleting] = useState<User | null>(null);

  const [query, setQuery] = useTableQuery(tableOptions);
  const users = useUsers({ ...toParams(query), page: query.page, perPage: query.perPage });
  const roles = useRoles();

  // E.g. the last item of the last page was deleted: step back to a page that exists.
  const totalPages = users.isPlaceholderData ? undefined : users.data?.meta.totalPages;
  useEffect(() => {
    if (totalPages !== undefined && query.page > Math.max(totalPages, 1)) {
      setQuery({ page: Math.max(totalPages, 1) }, { replace: true });
    }
  }, [totalPages, query.page, setQuery]);

  const toggleRole = (code: string) => {
    setSelectedRoles((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  };

  const resetForm = (user: User | null = null) => {
    setEditing(user);
    setEmail(user?.email ?? "");
    setName(user?.name ?? "");
    setPassword("");
    setAvatar(null);
    setRemoveAvatar(false);
    setSelectedRoles(user?.roles.map((r) => r.code) ?? []);
  };

  const openForm = (user: User | null) => {
    resetForm(user);
    setFormOpen(true);
  };

  const saveUser = useMutation({
    mutationFn: async () => {
      const avatarUri = avatar ? (await uploadFile(avatar)).uri : undefined;
      if (editing) {
        return (
          await api.patch<User>(`/users/${editing.id}`, {
            email,
            name: name || null,
            password: password || undefined, // blank keeps the current password
            avatarUri: avatarUri ?? (removeAvatar ? null : undefined),
            roles: selectedRoles,
          })
        ).data;
      }
      return (
        await api.post<User>("/users", {
          email,
          name: name || undefined,
          password,
          avatarUri,
          roles: selectedRoles,
        })
      ).data;
    },
    onSuccess: () => {
      toast.success(editing ? "User updated" : "User created");
      setFormOpen(false);
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err) => toast.error(errorMessage(err, "Failed to save user")),
  });

  const deleteUser = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/users/${id}`);
    },
    onSuccess: () => {
      toast.success("User deleted");
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err) => toast.error(errorMessage(err, "Failed to delete user")),
  });

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle>Users</CardTitle>
          <CardDescription>Manage user accounts and their roles.</CardDescription>
        </div>
        <Button onClick={() => openForm(null)}>
          <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
          Add user
        </Button>
      </CardHeader>
      <CardContent className="min-w-0">
        <DataTable
          columns={columns.map((c) =>
            c.id === "roles"
              ? {
                  ...c,
                  meta: {
                    ...c.meta,
                    filterKey: "role",
                    filterOptions: roles.data?.map((r) => ({ value: r.code, label: r.name })) ?? [],
                  },
                }
              : c,
          )}
          data={users.data?.data ?? []}
          total={users.data?.meta.total ?? 0}
          query={query}
          onQueryChange={setQuery}
          isLoading={users.isLoading}
          emptyMessage={users.isError ? "Failed to load users." : "No users found."}
          actions={(u) => (
            <>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Edit ${u.email}`}
                title="Edit"
                onClick={() => openForm(u)}
              >
                <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
              </Button>
              <Button
                size="icon-sm"
                variant="destructive"
                aria-label={`Delete ${u.email}`}
                title="Delete"
                onClick={() => setDeleting(u)}
              >
                <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
              </Button>
            </>
          )}
        />
      </CardContent>

      <FormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? "Edit user" : "Add user"}
        description={editing ? `Editing ${editing.email}` : "Create a new user account."}
        onSubmit={() => saveUser.mutate()}
        isPending={saveUser.isPending}
        submitLabel={editing ? "Update" : "Save"}
      >
        <FormField label="Email" htmlFor="email">
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </FormField>
        <FormField label="Name" htmlFor="name">
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <FormField label="Password" htmlFor="password">
          <Input
            id="password"
            type="password"
            required={!editing}
            minLength={8}
            placeholder={editing ? "Leave blank to keep current password" : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>
        <FormField label="Avatar" htmlFor="avatar">
          <Input
            id="avatar"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => setAvatar(e.target.files?.[0] ?? null)}
          />
          {editing?.avatarUri && !avatar ? (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={removeAvatar} onChange={(e) => setRemoveAvatar(e.target.checked)} />
              Remove current avatar
            </label>
          ) : null}
        </FormField>
        {roles.data?.length ? (
          <FormField label="Roles">
            <div className="flex flex-wrap gap-2">
              {roles.data.map((role) => {
                const checked = selectedRoles.includes(role.code);
                return (
                  <Button
                    key={role.code}
                    type="button"
                    size="sm"
                    variant={checked ? "default" : "outline"}
                    title={role.description ?? undefined}
                    onClick={() => toggleRole(role.code)}
                  >
                    {role.name}
                  </Button>
                );
              })}
            </div>
          </FormField>
        ) : null}
      </FormModal>

      <FormModal
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete user"
        description={`Delete ${deleting?.email}? This cannot be undone.`}
        onSubmit={() => deleting && deleteUser.mutate(deleting.id)}
        isPending={deleteUser.isPending}
        submitLabel="Delete"
        pendingLabel="Deleting…"
        submitVariant="destructive"
      />
    </Card>
  );
}
