import { useSyncExternalStore } from "react";
import { subscribeHash } from "@/lib/table-query";
import { FlockDetailPage } from "./flock-detail";
import { KandangDetailPage } from "./detail";
import { KandangListPage } from "./list";

/** `#/master-kandang/kandang`, `…/:id` and `…/:id/flock/:flockId`. */
export function KandangPage() {
  const path = useSyncExternalStore(subscribeHash, () => window.location.hash.split("?")[0]);
  const [, id, flockId] = path.match(/^#\/master-kandang\/kandang\/(\d+)(?:\/flock\/(\d+))?$/) ?? [];
  if (flockId) return <FlockDetailPage key={path} kandangId={Number(id)} flockId={Number(flockId)} />;
  if (id) return <KandangDetailPage key={path} id={Number(id)} />;
  return <KandangListPage />;
}
