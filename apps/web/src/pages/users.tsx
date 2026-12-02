import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toast } from "sonner";
import { api, uploadFile, type User } from "@/lib/api";
import { useRoles, useUsers } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const errorMessage = (err: unknown, fallback: string) =>
  (axios.isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined) ?? fallback;

export function UsersPage() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<User | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const users = useUsers();
  const roles = useRoles();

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
    setFormKey((k) => k + 1); // remounts the form to clear the file input
  };

  const startEdit = (user: User) => {
    setConfirmDeleteId(null);
    resetForm(user);
    window.scrollTo({ top: 0, behavior: "smooth" });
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
      resetForm();
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err) => toast.error(errorMessage(err, "Failed to save user")),
  });

  const deleteUser = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/users/${id}`);
    },
    onSuccess: (_data, id) => {
      toast.success("User deleted");
      setConfirmDeleteId(null);
      if (editing?.id === id) resetForm();
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err) => toast.error(errorMessage(err, "Failed to delete user")),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveUser.mutate();
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[22rem_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>{editing ? "Edit user" : "Add user"}</CardTitle>
          <CardDescription>
            {editing ? `Editing ${editing.email}` : "Sample CRUD against MySQL via Prisma."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form key={formKey} onSubmit={onSubmit} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required={!editing}
                minLength={8}
                placeholder={editing ? "Leave blank to keep current password" : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="avatar">Avatar</Label>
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
            </div>
            {roles.data?.length ? (
              <div className="grid gap-2">
                <Label>Roles</Label>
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
              </div>
            ) : null}
            <Button type="submit" disabled={saveUser.isPending}>
              {saveUser.isPending ? "Saving…" : editing ? "Update" : "Save"}
            </Button>
            {editing && (
              <Button type="button" variant="outline" disabled={saveUser.isPending} onClick={() => resetForm()}>
                Cancel
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardContent>
          {users.data?.length ? (
            <ul className="divide-y">
              {users.data.map((u) => (
                <li key={u.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                  {u.avatarUri ? (
                    <img src={u.avatarUri} alt="" className="size-8 shrink-0 rounded-full object-cover" />
                  ) : (
                    <div className="bg-muted size-8 shrink-0 rounded-full" />
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="font-medium">{u.name ?? "—"}</span>{" "}
                    <span className="text-muted-foreground">{u.email}</span>
                  </div>
                  {u.roles.length > 0 && (
                    <div className="flex flex-wrap justify-end gap-1">
                      {u.roles.map((r) => (
                        <span
                          key={r.code}
                          className="bg-secondary text-secondary-foreground rounded-md px-2 py-0.5 text-xs font-medium"
                        >
                          {r.name}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex shrink-0 gap-1">
                    {confirmDeleteId === u.id ? (
                      <>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={deleteUser.isPending}
                          onClick={() => deleteUser.mutate(u.id)}
                        >
                          {deleteUser.isPending ? "Deleting…" : "Confirm delete"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={deleteUser.isPending}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Edit ${u.email}`}
                          title="Edit"
                          disabled={saveUser.isPending}
                          onClick={() => startEdit(u)}
                        >
                          <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="destructive"
                          aria-label={`Delete ${u.email}`}
                          title="Delete"
                          disabled={saveUser.isPending || deleteUser.isPending}
                          onClick={() => setConfirmDeleteId(u.id)}
                        >
                          <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
                        </Button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">No users yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
