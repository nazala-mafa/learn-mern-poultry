import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/password-input";
import { FormField } from "@/components/form-modal";
import { api } from "@/lib/api";
import { t } from "@/lib/i18n";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const login = useMutation({
    mutationFn: () => api.post("/auth/login", { email, password }),
    // A reload drops everything cached for a previous account.
    onSuccess: () => window.location.reload(),
    onError: (err) =>
      toast.error(axios.isAxiosError(err) && err.response?.status === 401 ? t.auth.wrongCredentials : t.auth.loginFailed),
  });

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>MERN Poultry</CardTitle>
          <CardDescription>{t.auth.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              login.mutate();
            }}
          >
            <FormField label={t.users.email} htmlFor="login-email">
              <Input id="login-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </FormField>
            <FormField label={t.users.password} htmlFor="login-password">
              <PasswordInput id="login-password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </FormField>
            <Button type="submit" disabled={login.isPending}>
              {t.auth.login}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
