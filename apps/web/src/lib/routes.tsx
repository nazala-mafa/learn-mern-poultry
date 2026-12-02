import { useSyncExternalStore, type ReactNode } from "react";
import { DashboardSquare01Icon, WarehouseIcon, DnaIcon, UserMultipleIcon, UserShield01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { KandangPage } from "@/pages/kandang";
import { DashboardPage } from "@/pages/dashboard";
import { RolesPage } from "@/pages/roles";
import { StrainsPage } from "@/pages/strains";
import { UsersPage } from "@/pages/users";
import { subscribeHash } from "@/lib/table-query";

export type Route = { path: string; title: string; icon: ReactNode; page: ReactNode };

export const routes: [Route, ...Route[]] = [
  {
    path: "#/",
    title: "Dashboard",
    icon: <HugeiconsIcon icon={DashboardSquare01Icon} strokeWidth={2} />,
    page: <DashboardPage />,
  },
  {
    path: "#/strains",
    title: "Strain Ayam",
    icon: <HugeiconsIcon icon={DnaIcon} strokeWidth={2} />,
    page: <StrainsPage />,
  },
  {
    path: "#/kandang",
    title: "Kandang",
    icon: <HugeiconsIcon icon={WarehouseIcon} strokeWidth={2} />,
    page: <KandangPage />,
  },
  {
    path: "#/users",
    title: "Users",
    icon: <HugeiconsIcon icon={UserMultipleIcon} strokeWidth={2} />,
    page: <UsersPage />,
  },
  {
    path: "#/roles",
    title: "Roles",
    icon: <HugeiconsIcon icon={UserShield01Icon} strokeWidth={2} />,
    page: <RolesPage />,
  },
];

/** Current page, derived from the URL hash. Unknown hashes fall back to the dashboard. */
export function useRoute(): Route {
  const path = useSyncExternalStore(subscribeHash, () => window.location.hash.split("?")[0]);
  return routes.find((r) => r.path === path || path.startsWith(`${r.path}/`)) ?? routes[0];
}
