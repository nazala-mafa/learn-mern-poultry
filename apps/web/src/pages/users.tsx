import { useCan } from "@/lib/permissions";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import axios from "axios";
import { Add01Icon, Delete02Icon, PencilEdit02Icon, UserSwitchIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toast } from "sonner";
import { api, uploadFile, type User } from "@/lib/api";
import { useAuth, useRoles, useUsers } from "@/lib/queries";
import { toParams, useClampPage, useTableQuery } from "@/lib/table-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/data-table";
import { FormField, FormModal } from "@/components/form-modal";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/password-input";
import { t } from "@/lib/i18n";

const errorMessage = (err: unknown, fallback: string) =>
  (axios.isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined) ?? fallback;

const columns: ColumnDef<User>[] = [
  {
    id: "name",
    accessorFn: (u) => u.name ?? "",
    header: t.common.name,
    meta: { label: t.common.name },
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
  { accessorKey: "email", header: t.users.email, meta: { label: t.users.email } },
  {
    id: "roles",
    accessorFn: (u) => u.roles.map((r) => r.name),
    header: t.nav.roles,
    meta: { label: t.nav.roles },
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
    header: t.users.created,
    meta: { label: t.users.created },
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(t.locale),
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
  const can = useCan();
  const auth = useAuth().data;
  const roles = useRoles({}, can("role.read"));
  const canAssign = can("user.assign_role");
  /** The server refuses to change or impersonate an account with access you do not have. */
  const covers = (u: User) =>
    u.roles.every((r) => roles.data?.data.find((role) => role.code === r.code)?.permissions.every((p) => auth?.permissions.includes(p)) ?? true);
  const canImpersonate = can("user.impersonate") && !auth?.impersonator;

  useClampPage(users.isPlaceholderData ? undefined : users.data?.meta.totalPages, query.page, setQuery);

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
            roles: canAssign ? selectedRoles : undefined,
          })
        ).data;
      }
      return (
        await api.post<User>("/users", {
          email,
          name: name || undefined,
          password,
          avatarUri,
          roles: canAssign ? selectedRoles : undefined,
        })
      ).data;
    },
    onSuccess: () => {
      toast.success(editing ? t.users.updated : t.users.added);
      setFormOpen(false);
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err) => toast.error(errorMessage(err, t.users.saveFailed)),
  });

  const deleteUser = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/users/${id}`);
    },
    onSuccess: () => {
      toast.success(t.users.deleted);
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err) => toast.error(errorMessage(err, t.users.deleteFailed)),
  });

  const impersonate = useMutation({
    mutationFn: (id: number) => api.post(`/auth/impersonate/${id}`),
    // A reload drops everything cached for the previous account.
    onSuccess: () => {
      window.location.hash = "#/";
      window.location.reload();
    },
    onError: (err) => toast.error(errorMessage(err, t.users.impersonateFailed)),
  });

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <CardTitle>{t.nav.users}</CardTitle>
          <CardDescription>{t.users.description}</CardDescription>
        </div>
        {can("user.create") && (
          <Button onClick={() => openForm(null)}>
            <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
            {t.users.add}
          </Button>
        )}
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
                    filterOptions: roles.data?.data.map((r) => ({ value: r.code, label: r.name })) ?? [],
                  },
                }
              : c,
          )}
          data={users.data?.data ?? []}
          total={users.data?.meta.total ?? 0}
          query={query}
          onQueryChange={setQuery}
          isLoading={users.isLoading}
          emptyMessage={users.isError ? t.users.loadFailed : t.users.empty}
          actions={(u) => (
            <>
              {canImpersonate && covers(u) && u.id !== auth?.user.id ? (
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={t.users.impersonateName(u.email)}
                  title={t.users.impersonate}
                  disabled={impersonate.isPending}
                  onClick={() => impersonate.mutate(u.id)}
                >
                  <HugeiconsIcon icon={UserSwitchIcon} strokeWidth={2} />
                </Button>
              ) : null}
              {can("user.update") && covers(u) && (
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={t.common.editName(u.email)}
                  title={t.common.edit}
                  onClick={() => openForm(u)}
                >
                  <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
                </Button>
              )}
              {can("user.delete") && covers(u) && u.id !== auth?.user.id && (
                <Button
                  size="icon-sm"
                  variant="destructive"
                  aria-label={t.common.deleteName(u.email)}
                  title={t.common.delete}
                  onClick={() => setDeleting(u)}
                >
                  <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
                </Button>
              )}
            </>
          )}
        />
      </CardContent>

      <FormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? t.users.edit : t.users.add}
        description={editing ? t.users.editing(editing.email) : t.users.createHint}
        onSubmit={() => saveUser.mutate()}
        isPending={saveUser.isPending}
        submitLabel={editing ? t.users.update : t.common.save}
      >
        <FormField label={t.users.email} htmlFor="email">
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </FormField>
        <FormField label={t.common.name} htmlFor="name">
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <FormField label={t.users.password} htmlFor="password">
          <PasswordInput
            id="password"
            required={!editing}
            minLength={8}
            placeholder={editing ? t.users.keepPassword : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>
        {can("upload.create") && (
          <FormField label={t.users.avatar} htmlFor="avatar">
            <Input
              id="avatar"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => setAvatar(e.target.files?.[0] ?? null)}
            />
            {editing?.avatarUri && !avatar ? (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={removeAvatar} onChange={(e) => setRemoveAvatar(e.target.checked)} />
                {t.users.removeAvatar}
              </label>
            ) : null}
          </FormField>
        )}
        {canAssign && roles.data?.data.length ? (
          <FormField label={t.nav.roles}>
            <div className="flex flex-wrap gap-2">
              {roles.data.data.map((role) => {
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
        title={t.users.delete}
        description={t.common.deleteConfirm(deleting?.email ?? "")}
        onSubmit={() => deleting && deleteUser.mutate(deleting.id)}
        isPending={deleteUser.isPending}
        submitLabel={t.common.delete}
        pendingLabel={t.common.deleting}
        submitVariant="destructive"
      />
    </Card>
  );
}
