import { useSyncExternalStore } from "react";
import { subscribeHash } from "@/lib/table-query";
import { PakanListPage } from "./list";
import { PerhitunganPage } from "./perhitungan";
import { SisaPage } from "./sisa";

/** `#/pemberian-pakan`, `/baru`, `/:id/perhitungan` and `/:id/pemberian`. */
export function PemberianPakanPage() {
  const path = useSyncExternalStore(subscribeHash, () => window.location.hash.split("?")[0]);
  if (path === "#/pemberian-pakan/baru") return <PerhitunganPage key={path} />;
  const [, id, form] = path.match(/^#\/pemberian-pakan\/(\d+)\/(perhitungan|pemberian)$/) ?? [];
  if (form === "perhitungan") return <PerhitunganPage key={path} id={Number(id)} />;
  if (form === "pemberian") return <SisaPage key={path} id={Number(id)} />;
  return <PakanListPage />;
}
