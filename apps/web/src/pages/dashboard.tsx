import { useCan } from "@/lib/permissions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useHealth, useRoles, useUsers } from "@/lib/queries";
import { t } from "@/lib/i18n";

export function DashboardPage() {
  const can = useCan();
  const health = useHealth();
  const users = useUsers({ perPage: 1 }, can("user.read")); // only the summary is needed
  const roles = useRoles({}, can("role.read"));

  const stats = [
    ...(can("user.read") ? [{ label: t.nav.users, value: users.data?.summary.total ?? "—", href: "#/users" }] : []),
    ...(can("role.read") ? [{ label: t.nav.roles, value: roles.data?.meta.total ?? "—", href: "#/roles" }] : []),
    {
      label: "API",
      value: health.isLoading ? t.dashboard.checking : health.isError ? t.dashboard.offline : (health.data?.status ?? "—"),
    },
    { label: t.dashboard.database, value: health.data?.db ?? "—" },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const card = (
          <Card className="h-full">
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-3xl tabular-nums">{stat.value}</CardTitle>
            </CardHeader>
            {stat.href ? <CardContent className="text-muted-foreground text-sm">{t.dashboard.viewDetails}</CardContent> : null}
          </Card>
        );
        return stat.href ? (
          <a key={stat.label} href={stat.href}>
            {card}
          </a>
        ) : (
          <div key={stat.label}>{card}</div>
        );
      })}
    </div>
  );
}
