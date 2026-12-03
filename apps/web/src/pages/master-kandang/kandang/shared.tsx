import { useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";
import type { Kandang } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormModal } from "@/components/form-modal";
import { t } from "@/lib/i18n";

export const formatNumber = (value: number) => value.toLocaleString(t.locale);

const errorMessage = (err: unknown, fallback: string) =>
  (axios.isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined) ?? fallback;

/** Modal that runs one write request, then refreshes the queries under `queryKey`. */
export function SaveModal({
  onClose,
  title,
  description,
  save,
  successMessage,
  destructive,
  submitDisabled,
  queryKey = "kandang",
  children,
}: {
  onClose: () => void;
  title: string;
  description?: string;
  save: () => Promise<unknown>;
  successMessage: string;
  destructive?: boolean;
  submitDisabled?: boolean;
  queryKey?: string;
  children?: ReactNode;
}) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: () => {
      toast.success(successMessage);
      onClose();
      return queryClient.invalidateQueries({ queryKey: [queryKey] });
    },
    onError: (err) => toast.error(errorMessage(err, t.common.saveFailed)),
  });

  return (
    <FormModal
      open
      onOpenChange={(open) => !open && onClose()}
      title={title}
      description={description}
      onSubmit={() => mutation.mutate()}
      isPending={mutation.isPending}
      submitDisabled={submitDisabled}
      submitLabel={destructive ? t.common.delete : t.common.save}
      pendingLabel={destructive ? t.common.deleting : t.common.saving}
      submitVariant={destructive ? "destructive" : "default"}
    >
      {children}
    </FormModal>
  );
}

/** Open/closed state of a modal that may be editing an item (`null` = adding). */
export function useModal<T>() {
  const [state, setState] = useState<{ item: T | null } | null>(null);
  return { state, open: (item: T | null = null) => setState({ item }), close: () => setState(null) };
}

export function InfoCard({ kandang, extra }: { kandang: Kandang; extra: [string, string] }) {
  const rows: [string, string][] = [
    [t.kandang.strainName, kandang.strain.name],
    [t.kandang.name, kandang.nama],
    extra,
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.kandang.info}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
