import { useCan } from "@/lib/permissions";
import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type PakanDetail } from "@/lib/api";
import { usePakan } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SaveModal } from "../master-kandang/kandang/shared";
import { dateLabel, errorMessage, formatKg, LIST_HREF, Message, UserSelect } from "./shared";
import { t } from "@/lib/i18n";

/** Records the feeding of one calculation: who did it and what was left per flock. */
export function SisaPage({ id }: { id: number }) {
  const detail = usePakan(id);
  if (!detail.data) return <Message>{detail.isError ? t.common.notFound : t.common.loading}</Message>;
  return <SisaForm data={detail.data} />;
}

function SisaForm({ data }: { data: PakanDetail }) {
  const queryClient = useQueryClient();
  const can = useCan();
  const flocks = [...new Map(data.items.map((i) => [i.flockId, i.flock]))].map(([flockId, nama]) => {
    const items = data.items.filter((i) => i.flockId === flockId);
    return {
      flockId,
      nama,
      jumlahAyam: items.reduce((sum, i) => sum + i.jumlahAyam, 0),
      kg: items.reduce((sum, i) => sum + i.jumlahAyam * i.perEkor, 0) / 1000,
    };
  });
  const [executor, setExecutor] = useState(data.userExecutorId ? String(data.userExecutorId) : "");
  const [sisa, setSisa] = useState<Record<number, string>>(() =>
    Object.fromEntries(flocks.map((f) => [f.flockId, String(data.sisa.find((s) => s.flockId === f.flockId)?.sisaKg ?? 0)])),
  );
  const [resetting, setResetting] = useState(false);
  const totalSisa = flocks.reduce((sum, f) => sum + Number(sisa[f.flockId]), 0);
  const { proporsiPagi: pagi, proporsiSore: sore } = data;

  const save = useMutation({
    mutationFn: () =>
      api.put(`/pemberian-pakan/${data.id}/sisa`, {
        userExecutorId: executor ? Number(executor) : null,
        items: flocks.map((f) => ({ flockId: f.flockId, sisaKg: Number(sisa[f.flockId]) })),
      }),
    onSuccess: async () => {
      toast.success(t.feeding.leftoverSaved);
      await queryClient.invalidateQueries({ queryKey: ["pakan"] });
      window.location.hash = LIST_HREF;
    },
    onError: (err) => toast.error(errorMessage(err, t.feeding.leftoverFailed)),
  });

  const info: [string, string][] = [
    [t.common.date, dateLabel(data.tanggal)],
    [t.nav.kandang, data.kandang],
    [t.feeding.morning, t.feeding.shareAt(pagi, data.waktuPagi)],
    [t.feeding.evening, t.feeding.shareAt(sore, data.waktuSore)],
    [t.nav.feedType, data.jenisPakan],
    [t.feeding.recorder, data.pencatat ?? "–"],
    [t.feeding.note, data.catatan ?? "–"],
  ];

  return (
    <form
      className="grid min-w-0 gap-4"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <Card>
        <CardHeader>
          <CardTitle>{t.feeding.leftoverTitle}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <dl className="grid gap-3 sm:grid-cols-2">
            {info.map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="max-w-sm">
            <UserSelect id="pelaksana" label={t.feeding.executor} value={executor} onChange={setExecutor} />
          </div>
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardContent className="min-w-0">
          {flocks.length === 0 ? (
            <Message>{t.feeding.noCalculation}</Message>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.flock.label}</TableHead>
                  <TableHead className="text-right">{t.feeding.chickens}</TableHead>
                  <TableHead className="text-right">{t.feeding.given}</TableHead>
                  <TableHead className="text-right">{t.feeding.morningKg}</TableHead>
                  <TableHead className="text-right">{t.feeding.eveningKg}</TableHead>
                  <TableHead>{t.feeding.leftover}</TableHead>
                  <TableHead className="text-right">{t.feeding.consumption}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {flocks.map((f) => (
                  <TableRow key={f.flockId}>
                    <TableCell>{f.nama}</TableCell>
                    <TableCell className="text-right">{formatKg(f.jumlahAyam)}</TableCell>
                    <TableCell className="text-right">{formatKg(f.kg)}</TableCell>
                    <TableCell className="text-right">{formatKg((f.kg * pagi) / 100)}</TableCell>
                    <TableCell className="text-right">{formatKg((f.kg * sore) / 100)}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        required
                        min={0}
                        step={0.01}
                        className="w-28"
                        aria-label={t.feeding.leftoverFor(f.nama)}
                        value={sisa[f.flockId]}
                        onChange={(e) => setSisa((s) => ({ ...s, [f.flockId]: e.target.value }))}
                      />
                    </TableCell>
                    <TableCell className="text-right">{formatKg(f.kg - Number(sisa[f.flockId]))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell>{t.common.total}</TableCell>
                  <TableCell className="text-right">{formatKg(data.jumlahAyam)}</TableCell>
                  <TableCell className="text-right">{formatKg(data.pemberianKg)}</TableCell>
                  <TableCell className="text-right">{formatKg((data.pemberianKg * pagi) / 100)}</TableCell>
                  <TableCell className="text-right">{formatKg((data.pemberianKg * sore) / 100)}</TableCell>
                  <TableCell>{formatKg(totalSisa)}</TableCell>
                  <TableCell className="text-right">{formatKg(data.pemberianKg - totalSisa)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        {data.sisa.length > 0 && can("pakan.delete") && (
          <Button type="button" variant="destructive" className="mr-auto" onClick={() => setResetting(true)}>
            {t.feeding.deleteLeftover}
          </Button>
        )}
        <Button variant="outline" asChild>
          <a href={LIST_HREF}>{t.common.back}</a>
        </Button>
        <Button type="submit" disabled={save.isPending || !flocks.length}>
          {save.isPending ? t.common.saving : t.common.save}
        </Button>
      </div>
      {resetting && (
        <SaveModal
          queryKey="pakan"
          destructive
          title={t.feeding.deleteLeftoverTitle}
          description={t.feeding.deleteLeftoverDescription}
          successMessage={t.feeding.leftoverDeleted}
          save={async () => {
            await api.delete(`/pemberian-pakan/${data.id}/sisa`);
            window.location.hash = LIST_HREF;
          }}
          onClose={() => setResetting(false)}
        />
      )}
    </form>
  );
}
