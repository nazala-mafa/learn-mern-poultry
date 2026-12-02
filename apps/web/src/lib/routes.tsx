import type { PermissionCode } from "@/lib/permissions";
import { useSyncExternalStore, type ReactNode } from "react";
import { Alert02Icon, Analytics01Icon, WeightScale01Icon, DeliveryBox01Icon, FirstAidKitIcon, DashboardSquare01Icon, WarehouseIcon, DnaIcon, Leaf01Icon, MedicineBottle01Icon, Calendar03Icon, InjectionIcon, PackageIcon, EggsIcon, UserGroupIcon, UserMultipleIcon, UserShield01Icon, UserCircleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { KandangPage } from "@/pages/master-kandang/kandang";
import { DashboardPage } from "@/pages/dashboard";
import { RolesPage } from "@/pages/roles";
import { StrainsPage } from "@/pages/master-kandang/strains";
import { CustomerAyamAfkirPage } from "@/pages/master-kandang/customer-ayam-afkir";
import { JenisPakanPage, JenisTreatmentPage, MetodeTreatmentPage } from "@/pages/master-kandang/name-pages";
import { TreatmentPage } from "@/pages/treatment";
import { PemberianPakanPage } from "@/pages/pemberian-pakan";
import { ProduksiTelurPage } from "@/pages/produksi-telur";
import { SamplingBobotPage } from "@/pages/sampling-bobot";
import { PengadaanPage } from "@/pages/populasi/pengadaan";
import { PopulasiPage } from "@/pages/populasi/populasi";
import { AfkirPage } from "@/pages/populasi/afkir";
import { KarantinaPage } from "@/pages/populasi/karantina";
import { UsersPage } from "@/pages/users";
import { ProfilePage } from "@/pages/profile";
import { subscribeHash } from "@/lib/table-query";
import { t } from "@/lib/i18n";

export type Route = {
  path: string;
  title: string;
  icon: ReactNode;
  page: ReactNode;
  group?: string;
  /** Collapsible parent item; routes sharing one must be adjacent. */
  submenu?: { title: string; icon: ReactNode };
  /** Reached from elsewhere than the sidebar menu. */
  hidden?: boolean;
  /** Needed to see the menu and open the page. Without it every user may. */
  permission?: PermissionCode;
};

const MASTER_KANDANG = t.nav.masterKandang;
const SETTING = t.nav.setting;
const CHICKEN = { title: t.chicken.group, icon: <HugeiconsIcon icon={Analytics01Icon} strokeWidth={2} /> };

export const routes: [Route, ...Route[]] = [
  {
    path: "#/",
    title: t.nav.dashboard,
    icon: <HugeiconsIcon icon={DashboardSquare01Icon} strokeWidth={2} />,
    page: <DashboardPage />,
  },
  {
    path: "#/pengadaan-ayam",
    permission: "populasi.read",
    title: t.chicken.procurement,
    submenu: CHICKEN,
    icon: <HugeiconsIcon icon={DeliveryBox01Icon} strokeWidth={2} />,
    page: <PengadaanPage />,
  },
  {
    path: "#/populasi-ayam",
    permission: "populasi.read",
    title: t.chicken.population,
    submenu: CHICKEN,
    icon: <HugeiconsIcon icon={Analytics01Icon} strokeWidth={2} />,
    page: <PopulasiPage />,
  },
  {
    path: "#/ayam-afkir",
    permission: "populasi.read",
    title: t.chicken.culled,
    submenu: CHICKEN,
    icon: <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />,
    page: <AfkirPage />,
  },
  {
    path: "#/ayam-karantina",
    permission: "populasi.read",
    title: t.chicken.quarantine,
    submenu: CHICKEN,
    icon: <HugeiconsIcon icon={FirstAidKitIcon} strokeWidth={2} />,
    page: <KarantinaPage />,
  },
  {
    path: "#/pemberian-pakan",
    permission: "pakan.read",
    title: t.nav.feeding,
    icon: <HugeiconsIcon icon={PackageIcon} strokeWidth={2} />,
    page: <PemberianPakanPage />,
  },
  {
    path: "#/produksi-telur",
    permission: "telur.read",
    title: t.nav.eggs,
    icon: <HugeiconsIcon icon={EggsIcon} strokeWidth={2} />,
    page: <ProduksiTelurPage />,
  },
  {
    path: "#/treatment",
    permission: "treatment.read",
    title: t.nav.treatment,
    icon: <HugeiconsIcon icon={Calendar03Icon} strokeWidth={2} />,
    page: <TreatmentPage />,
  },
  {
    path: "#/sampling-bobot-ayam",
    permission: "sampling.read",
    title: t.sampling.title,
    icon: <HugeiconsIcon icon={WeightScale01Icon} strokeWidth={2} />,
    page: <SamplingBobotPage />,
  },
  {
    path: "#/master-kandang/strains",
    permission: "master.read",
    title: t.nav.strain,
    group: MASTER_KANDANG,
    icon: <HugeiconsIcon icon={DnaIcon} strokeWidth={2} />,
    page: <StrainsPage />,
  },
  {
    path: "#/master-kandang/kandang",
    permission: "kandang.read",
    title: t.nav.kandang,
    group: MASTER_KANDANG,
    icon: <HugeiconsIcon icon={WarehouseIcon} strokeWidth={2} />,
    page: <KandangPage />,
  },
  {
    path: "#/master-kandang/jenis-pakan",
    permission: "master.read",
    title: t.nav.feedType,
    group: MASTER_KANDANG,
    icon: <HugeiconsIcon icon={Leaf01Icon} strokeWidth={2} />,
    page: <JenisPakanPage />,
  },
  {
    path: "#/master-kandang/jenis-treatment",
    permission: "master.read",
    title: t.nav.treatmentType,
    group: MASTER_KANDANG,
    icon: <HugeiconsIcon icon={MedicineBottle01Icon} strokeWidth={2} />,
    page: <JenisTreatmentPage />,
  },
  {
    path: "#/master-kandang/metode-treatment",
    permission: "master.read",
    title: t.nav.treatmentMethod,
    group: MASTER_KANDANG,
    icon: <HugeiconsIcon icon={InjectionIcon} strokeWidth={2} />,
    page: <MetodeTreatmentPage />,
  },
  {
    path: "#/master-kandang/customer-ayam-afkir",
    permission: "master.read",
    title: t.nav.customer,
    group: MASTER_KANDANG,
    icon: <HugeiconsIcon icon={UserGroupIcon} strokeWidth={2} />,
    page: <CustomerAyamAfkirPage />,
  },
  {
    path: "#/users",
    permission: "user.read",
    title: t.nav.users,
    group: SETTING,
    icon: <HugeiconsIcon icon={UserMultipleIcon} strokeWidth={2} />,
    page: <UsersPage />,
  },
  {
    path: "#/roles",
    permission: "role.read",
    title: t.nav.roles,
    group: SETTING,
    icon: <HugeiconsIcon icon={UserShield01Icon} strokeWidth={2} />,
    page: <RolesPage />,
  },
  {
    path: "#/profile",
    title: t.nav.profile,
    hidden: true,
    icon: <HugeiconsIcon icon={UserCircleIcon} strokeWidth={2} />,
    page: <ProfilePage />,
  },
];

/** Current page, derived from the URL hash. Unknown hashes fall back to the dashboard. */
export function useRoute(): Route {
  const path = useSyncExternalStore(subscribeHash, () => window.location.hash.split("?")[0]);
  return routes.find((r) => r.path === path || path.startsWith(`${r.path}/`)) ?? routes[0];
}
