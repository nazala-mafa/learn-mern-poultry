import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useRoles } from "@/lib/queries";

export function RolesPage() {
  const roles = useRoles();

  if (!roles.data?.length) {
    const message = roles.isLoading ? "Loading…" : roles.isError ? "Failed to load roles." : "No roles yet.";
    return <p className="text-muted-foreground text-sm">{message}</p>;
  }

  return (
    <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
      {roles.data.map((role) => (
        <Card key={role.code}>
          <CardHeader>
            <CardTitle>{role.name}</CardTitle>
            {role.description ? <CardDescription>{role.description}</CardDescription> : null}
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1">
            {role.permissions.map((code) => (
              <span key={code} className="bg-secondary text-secondary-foreground rounded-md px-2 py-0.5 text-xs">
                {code}
              </span>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
