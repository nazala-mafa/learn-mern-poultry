import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type User } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function App() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");

  const health = useQuery({
    queryKey: ["health"],
    queryFn: async () => (await api.get<{ status: string; db: string }>("/health")).data,
  });

  const users = useQuery({
    queryKey: ["users"],
    queryFn: async () => (await api.get<User[]>("/users")).data,
  });

  const createUser = useMutation({
    mutationFn: async (body: { email: string; name?: string }) =>
      (await api.post<User>("/users", body)).data,
    onSuccess: () => {
      toast.success("User created");
      setEmail("");
      setName("");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: () => toast.error("Failed to create user"),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    createUser.mutate({ email, name: name || undefined });
  };

  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-6">
      <header>
        <h1 className="text-3xl font-bold">🐔 MERN Poultry</h1>
        <p className="text-muted-foreground text-sm">
          API:{" "}
          {health.isLoading ? "checking…" : health.isError ? "❌ offline" : `✅ ${health.data?.status} · db ${health.data?.db}`}
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Add user</CardTitle>
          <CardDescription>Sample CRUD against MySQL via Prisma.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <Button type="submit" disabled={createUser.isPending}>
              {createUser.isPending ? "Saving…" : "Save"}
            </Button>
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
                <li key={u.id} className="py-2 text-sm">
                  <span className="font-medium">{u.name ?? "—"}</span>{" "}
                  <span className="text-muted-foreground">{u.email}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">No users yet.</p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
