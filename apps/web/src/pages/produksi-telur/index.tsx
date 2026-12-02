import { useCan } from "@/lib/permissions";
import { useSyncExternalStore } from "react";
import { subscribeHash } from "@/lib/table-query";
import { TelurFormPage } from "./form";
import { TelurListPage } from "./list";
import { Message } from "../pemberian-pakan/shared";
import { t } from "@/lib/i18n";

/** `#/produksi-telur`, `/baru` and `/:id`. */
export function ProduksiTelurPage() {
  const path = useSyncExternalStore(subscribeHash, () => window.location.hash.split("?")[0]);
  const can = useCan();
  if (path === "#/produksi-telur/baru") return can("telur.create") ? <TelurFormPage key={path} /> : <Message>{t.common.forbidden}</Message>;
  const [, id] = path.match(/^#\/produksi-telur\/(\d+)$/) ?? [];
  if (id && !can("telur.update")) return <Message>{t.common.forbidden}</Message>;
  if (id) return <TelurFormPage key={path} id={Number(id)} />;
  return <TelurListPage />;
}
