import { useSyncExternalStore } from "react";
import { subscribeHash } from "@/lib/table-query";
import { TelurFormPage } from "./form";
import { TelurListPage } from "./list";

/** `#/produksi-telur`, `/baru` and `/:id`. */
export function ProduksiTelurPage() {
  const path = useSyncExternalStore(subscribeHash, () => window.location.hash.split("?")[0]);
  if (path === "#/produksi-telur/baru") return <TelurFormPage key={path} />;
  const [, id] = path.match(/^#\/produksi-telur\/(\d+)$/) ?? [];
  if (id) return <TelurFormPage key={path} id={Number(id)} />;
  return <TelurListPage />;
}
