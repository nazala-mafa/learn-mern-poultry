import { toast } from "sonner";
import { registerSW } from "virtual:pwa-register";
import { t } from "@/lib/i18n";

const UPDATE_CHECK_MS = 60 * 60 * 1000;

/** Registers the service worker and offers a reload when a new version is deployed. */
export function registerPwa() {
  const update = registerSW({
    onNeedRefresh() {
      toast.info(t.pwa.updateAvailable, {
        duration: Infinity,
        action: { label: t.pwa.reload, onClick: () => void update(true) },
      });
    },
    onRegisteredSW(_url, registration) {
      // An installed app can stay open for days without a navigation.
      if (registration) setInterval(() => void registration.update().catch(() => {}), UPDATE_CHECK_MS);
    },
  });
}
