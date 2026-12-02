import { useSyncExternalStore } from "react";
import { useCan } from "@/lib/permissions";
import { subscribeHash } from "@/lib/table-query";
import { Message } from "../pemberian-pakan/shared";
import { SamplingFormPage } from "./form";
import { LIST_HREF, SamplingListPage } from "./list";
import { t } from "@/lib/i18n";

/** `#/sampling-bobot-ayam`, `/baru` and `/:id`. */
export function SamplingBobotPage() {
  const path = useSyncExternalStore(subscribeHash, () => window.location.hash.split("?")[0]);
  const can = useCan();
  const sub = path.slice(LIST_HREF.length + 1);
  if (sub === "baru") return can("sampling.create") ? <SamplingFormPage key={path} /> : <Message>{t.common.forbidden}</Message>;
  if (/^\d+$/.test(sub)) {
    return can("sampling.update") ? <SamplingFormPage key={path} id={Number(sub)} /> : <Message>{t.common.forbidden}</Message>;
  }
  return <SamplingListPage />;
}
