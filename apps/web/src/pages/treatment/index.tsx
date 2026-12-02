import { useSyncExternalStore } from "react";
import { subscribeHash } from "@/lib/table-query";
import { TreatmentCalendarPage } from "./calendar";
import { TreatmentListPage } from "./list";

/** `#/treatment` and `#/treatment/:kandangId/:yyyy-mm`. */
export function TreatmentPage() {
  const path = useSyncExternalStore(subscribeHash, () => window.location.hash.split("?")[0]);
  const [, kandangId, bulan] = path.match(/^#\/treatment\/(\d+)\/(\d{4}-(?:0[1-9]|1[0-2]))$/) ?? [];
  if (bulan) return <TreatmentCalendarPage key={path} kandangId={Number(kandangId)} bulan={bulan} />;
  return <TreatmentListPage />;
}
