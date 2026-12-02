import { useSyncExternalStore, type ReactNode } from "react";
import { DashboardSquare01Icon, WarehouseIcon, DnaIcon, Leaf01Icon, MedicineBottle01Icon, Calendar03Icon, InjectionIcon, PackageIcon, UserGroupIcon, UserMultipleIcon, UserShield01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { KandangPage } from "@/pages/master-kandang/kandang";
import { DashboardPage } from "@/pages/dashboard";
import { RolesPage } from "@/pages/roles";
import { StrainsPage } from "@/pages/master-kandang/strains";
import { CustomerAyamAfkirPage } from "@/pages/master-kandang/customer-ayam-afkir";
import { JenisPakanPage, JenisTreatmentPage, MetodeTreatmentPage } from "@/pages/master-kandang/name-pages";
import { TreatmentPage } from "@/pages/treatment";
import { PemberianPakanPage } from "@/pages/pemberian-pakan";
import { UsersPage } from "@/pages/users";
import { subscribeHash } from "@/lib/table-query";

export type Route = { path: string; title: string; icon: ReactNode; page: ReactNode; group?: string };

const MASTER_KANDANG = "Master Data Kandang";
const SETTING = "Setting";

export const routes: [Route, ...Route[]] = [
  {
    path: "#/",
    title: "Dashboard",
    icon: <HugeiconsIcon icon={DashboardSquare01Icon} strokeWidth={2} />,
    page: <DashboardPage />,
  },
  {
    path: "#/pemberian-pakan",
    title: "Pemberian Pakan",
    icon: <HugeiconsIcon icon={PackageIcon} strokeWidth={2} />,
    page: <PemberianPakanPage />,
  },
  {
    path: "#/treatment",
    title: "Treatment",
    icon: <HugeiconsIcon icon={Calendar03Icon} strokeWidth={2} />,
    page: <TreatmentPage />,
  },
  {
    path: "#/master-kandang/strains",
    title: "Strain Ayam",
    group: MASTER_KANDANG,
    icon: <HugeiconsIcon icon={DnaIcon} strokeWidth={2} />,
    page: <StrainsPage />,
  },
  {
    path: "#/master-kandang/kandang",
    title: "Kandang",
    group: MASTER_KANDANG,
    icon: <HugeiconsIcon icon={WarehouseIcon} strokeWidth={2} />,
    page: <KandangPage />,
  },
  {
    path: "#/master-kandang/jenis-pakan",
    title: "Jenis Pakan",
    group: MASTER_KANDANG,
    icon: <HugeiconsIcon icon={Leaf01Icon} strokeWidth={2} />,
    page: <JenisPakanPage />,
  },
  {
    path: "#/master-kandang/jenis-treatment",
    title: "Jenis Treatment",
    group: MASTER_KANDANG,
    icon: <HugeiconsIcon icon={MedicineBottle01Icon} strokeWidth={2} />,
    page: <JenisTreatmentPage />,
  },
  {
    path: "#/master-kandang/metode-treatment",
    title: "Metode Treatment",
    group: MASTER_KANDANG,
    icon: <HugeiconsIcon icon={InjectionIcon} strokeWidth={2} />,
    page: <MetodeTreatmentPage />,
  },
  {
    path: "#/master-kandang/customer-ayam-afkir",
    title: "Customer Ayam Afkir",
    group: MASTER_KANDANG,
    icon: <HugeiconsIcon icon={UserGroupIcon} strokeWidth={2} />,
    page: <CustomerAyamAfkirPage />,
  },
  {
    path: "#/users",
    title: "Users",
    group: SETTING,
    icon: <HugeiconsIcon icon={UserMultipleIcon} strokeWidth={2} />,
    page: <UsersPage />,
  },
  {
    path: "#/roles",
    title: "Roles",
    group: SETTING,
    icon: <HugeiconsIcon icon={UserShield01Icon} strokeWidth={2} />,
    page: <RolesPage />,
  },
];

/** Current page, derived from the URL hash. Unknown hashes fall back to the dashboard. */
export function useRoute(): Route {
  const path = useSyncExternalStore(subscribeHash, () => window.location.hash.split("?")[0]);
  return routes.find((r) => r.path === path || path.startsWith(`${r.path}/`)) ?? routes[0];
}
