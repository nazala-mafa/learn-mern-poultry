import { useQueryClient } from "@tanstack/react-query";
import { api, type Kandang, type KandangDeleteImpact } from "@/lib/api";
import { useKandangDeleteImpact } from "@/lib/queries";
import { t } from "@/lib/i18n";
import { formatNumber, SaveModal } from "./shared";

/** Confirmation that lists everything lost with the kandang. */
export function DeleteKandang({ kandang, onClose }: { kandang: Kandang; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: impact, isError, isFetching } = useKandangDeleteImpact(kandang.id);
  const lost = impact
    ? (Object.keys(t.kandang.impact) as (keyof KandangDeleteImpact)[]).filter((key) => impact[key] > 0)
    : [];

  return (
    <SaveModal
      onClose={onClose}
      title={t.common.deleteName(kandang.nama)}
      description={t.kandang.deleteWarning(kandang.nama)}
      save={async () => {
        await api.delete(`/master-kandang/kandang/${kandang.id}`);
        // Every module had data of this kandang, so drop their caches.
        queryClient.removeQueries({ predicate: (q) => !["auth", "kandang"].includes(String(q.queryKey[0])) });
      }}
      successMessage={t.kandang.deleted}
      destructive
      submitDisabled={!impact || isFetching}
    >
      {!impact ? (
        <p className="text-muted-foreground text-sm">{isError ? t.kandang.impactFailed : t.common.loading}</p>
      ) : !lost.length ? (
        <p className="text-sm">{t.kandang.noImpact}</p>
      ) : (
        <div className="grid gap-2 text-sm">
          <p className="font-medium">{t.kandang.impactTitle}</p>
          <ul className="divide-y rounded-md border">
            {lost.map((key) => (
              <li key={key} className="flex justify-between gap-3 px-3 py-1.5">
                <span>{t.kandang.impact[key]}</span>
                <span className="font-medium tabular-nums">{formatNumber(impact[key])}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </SaveModal>
  );
}
