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

/** Records the feeding of one calculation: who did it and what was left per flock. */
export function SisaPage({ id }: { id: number }) {
  const detail = usePakan(id);
  if (!detail.data) return <Message>{detail.isError ? "Data tidak ditemukan." : "Memuat…"}</Message>;
  return <SisaForm data={detail.data} />;
}

function SisaForm({ data }: { data: PakanDetail }) {
  const queryClient = useQueryClient();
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
      toast.success("Pemberian dan sisa pakan disimpan");
      await queryClient.invalidateQueries({ queryKey: ["pakan"] });
      window.location.hash = LIST_HREF;
    },
    onError: (err) => toast.error(errorMessage(err, "Gagal menyimpan sisa pakan")),
  });

  const info: [string, string][] = [
    ["Tanggal", dateLabel(data.tanggal)],
    ["Kandang", data.kandang],
    ["Pemberian Pagi", `${pagi}%, jam ${data.waktuPagi}`],
    ["Pemberian Sore", `${sore}%, jam ${data.waktuSore}`],
    ["Jenis Pakan", data.jenisPakan],
    ["Pencatat", data.pencatat ?? "–"],
    ["Catatan", data.catatan ?? "–"],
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
          <CardTitle>Pemberian Pakan & Sisa Pakan</CardTitle>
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
            <UserSelect id="pelaksana" label="Pelaksana" value={executor} onChange={setExecutor} />
          </div>
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardContent className="min-w-0">
          {flocks.length === 0 ? (
            <Message>Pemberian pakan belum ditambahkan. Isi perhitungannya dulu.</Message>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Flock</TableHead>
                  <TableHead className="text-right">Jumlah Ayam</TableHead>
                  <TableHead className="text-right">Pemberian (kg)</TableHead>
                  <TableHead className="text-right">Pagi (kg)</TableHead>
                  <TableHead className="text-right">Sore (kg)</TableHead>
                  <TableHead>Sisa Pakan (kg)</TableHead>
                  <TableHead className="text-right">Konsumsi (kg)</TableHead>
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
                        aria-label={`Sisa pakan ${f.nama}`}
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
                  <TableCell>Total</TableCell>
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
        {data.sisa.length > 0 && (
          <Button type="button" variant="destructive" className="mr-auto" onClick={() => setResetting(true)}>
            Hapus Sisa Pakan
          </Button>
        )}
        <Button variant="outline" asChild>
          <a href={LIST_HREF}>Kembali</a>
        </Button>
        <Button type="submit" disabled={save.isPending || !flocks.length}>
          {save.isPending ? "Saving…" : "Simpan"}
        </Button>
      </div>
      {resetting && (
        <SaveModal
          queryKey="pakan"
          destructive
          title="Hapus sisa pakan?"
          description="Sisa pakan dan pelaksana dikosongkan. Perhitungannya tetap ada."
          successMessage="Sisa pakan dihapus"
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
