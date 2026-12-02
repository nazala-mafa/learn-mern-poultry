import { useCan } from "@/lib/permissions";
import { KandangDashboard } from "@/pages/dashboard-kandang";
import { t } from "@/lib/i18n";

export function DashboardPage() {
  const can = useCan();
  return can("kandang.read") ? <KandangDashboard /> : <p className="text-muted-foreground text-sm">{t.common.forbidden}</p>;
}
