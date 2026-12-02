import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";
import { api, uploadFile, type Auth } from "@/lib/api";
import { useCan } from "@/lib/permissions";
import { useAuth } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form-modal";
import { PasswordInput } from "@/components/password-input";
import { t } from "@/lib/i18n";

export function ProfilePage() {
  const auth = useAuth().data;
  if (!auth) return null;
  if (auth.impersonator) return <p className="text-muted-foreground text-sm">{t.profile.impersonating}</p>;
  return <ProfileForm user={auth.user} />;
}

function ProfileForm({ user }: { user: Auth["user"] }) {
  const queryClient = useQueryClient();
  const can = useCan();
  const [name, setName] = useState(user.name ?? "");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");

  const save = useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      const avatarUri = avatar ? (await uploadFile(avatar)).uri : removeAvatar ? null : undefined;
      const { data } = await api.patch<Auth>("/auth/me", {
        name: name.trim() || null,
        avatarUri,
        ...(password && { currentPassword, password }),
      });
      return { data, form };
    },
    onSuccess: ({ data, form }) => {
      // Updates the sidebar too.
      queryClient.setQueryData(["auth"], data);
      queryClient.invalidateQueries({ queryKey: ["users"] });
      form.reset(); // clears the file input
      setAvatar(null);
      setRemoveAvatar(false);
      setCurrentPassword("");
      setPassword("");
      toast.success(t.profile.saved);
    },
    onError: (err) =>
      toast.error((axios.isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined) ?? t.common.saveFailed),
  });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    save.mutate(e.currentTarget);
  };

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>{t.nav.profile}</CardTitle>
        <CardDescription>{t.profile.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4">
          <FormField label={t.users.email} htmlFor="email">
            <Input id="email" type="email" value={user.email} disabled />
          </FormField>
          <FormField label={t.common.name} htmlFor="name">
            <Input id="name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          {can("upload.create") && (
            <FormField label={t.users.avatar} htmlFor="avatar">
              {user.avatarUri && <img src={user.avatarUri} alt="" className="size-16 rounded-full object-cover" />}
              <Input
                id="avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => setAvatar(e.target.files?.[0] ?? null)}
              />
              {user.avatarUri && !avatar && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={removeAvatar} onChange={(e) => setRemoveAvatar(e.target.checked)} />
                  {t.users.removeAvatar}
                </label>
              )}
            </FormField>
          )}
          <FormField label={t.profile.newPassword} htmlFor="password">
            <PasswordInput
              id="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              placeholder={t.users.keepPassword}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormField>
          {password && (
            <FormField label={t.profile.currentPassword} htmlFor="current-password">
              <PasswordInput
                id="current-password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </FormField>
          )}
          <Button type="submit" className="justify-self-end" disabled={save.isPending}>
            {save.isPending ? t.common.saving : t.common.save}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
