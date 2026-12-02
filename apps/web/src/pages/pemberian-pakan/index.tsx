import { useCan } from "@/lib/permissions";
import { useSyncExternalStore } from "react";
import { subscribeHash } from "@/lib/table-query";
import { PakanListPage } from "./list";
import { PerhitunganPage } from "./perhitungan";
import { SisaPage } from "./sisa";
import { Message } from "./shared";
import { t } from "@/lib/i18n";

/** `#/pemberian-pakan`, `/baru`, `/:id/perhitungan` and `/:id/pemberian`. */
export function PemberianPakanPage() {
  const path = useSyncExternalStore(subscribeHash, () => window.location.hash.split("?")[0]);
  const can = useCan();
  if (path === "#/pemberian-pakan/baru") return can("pakan.create") ? <PerhitunganPage key={path} /> : <Message>{t.common.forbidden}</Message>;
  const [, id, form] = path.match(/^#\/pemberian-pakan\/(\d+)\/(perhitungan|pemberian)$/) ?? [];
  if (form && !can("pakan.update")) return <Message>{t.common.forbidden}</Message>;
  if (form === "perhitungan") return <PerhitunganPage key={path} id={Number(id)} />;
  if (form === "pemberian") return <SisaPage key={path} id={Number(id)} />;
  return <PakanListPage />;
}
