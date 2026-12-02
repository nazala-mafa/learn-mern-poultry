import { useSyncExternalStore, type ReactNode } from "react";
import { DashboardSquare01Icon, UserMultipleIcon, UserShield01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { DashboardPage } from "@/pages/dashboard";
import { RolesPage } from "@/pages/roles";
import { UsersPage } from "@/pages/users";

export type Route = { path: string; title: string; icon: ReactNode; page: ReactNode };

export const routes: [Route, ...Route[]] = [
  {
    path: "#/",
    title: "Dashboard",
    icon: <HugeiconsIcon icon={DashboardSquare01Icon} strokeWidth={2} />,
    page: <DashboardPage />,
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

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

/** Current page, derived from the URL hash. Unknown hashes fall back to the dashboard. */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return routes.find((r) => r.path === hash) ?? routes[0];
}
