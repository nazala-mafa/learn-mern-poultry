import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/queries";
import { t } from "@/lib/i18n";

/** Shown on every page while acting as another user. */
export function ImpersonationBanner() {
  const auth = useAuth().data;
  const stop = useMutation({
    mutationFn: () => api.delete("/auth/impersonate"),
    onSuccess: () => window.location.reload(),
    onError: () => toast.error(t.auth.stopFailed),
  });

  if (!auth?.impersonator) return null;

  return (
    <div role="status" className="bg-secondary text-secondary-foreground mx-4 mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2 text-sm">
      <span>{t.auth.impersonating(auth.user.name ?? auth.user.email)}</span>
      <Button size="sm" variant="outline" disabled={stop.isPending} onClick={() => stop.mutate()}>
        {t.auth.stopImpersonating}
      </Button>
    </div>
  );
}
