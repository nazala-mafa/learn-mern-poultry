import { useState } from "react";
import { Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api, type Pipa } from "@/lib/api";
import { useFlock } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/form-modal";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber, InfoCard, SaveModal, useModal } from "./shared";

function PipaForm({ url, pipa, onClose }: { url: string; pipa: Pipa | null; onClose: () => void }) {
  const [nama, setNama] = useState(pipa?.nama ?? "");
  const [kapasitas, setKapasitas] = useState(pipa ? String(pipa.kapasitas) : "");
  const body = () => ({ nama, kapasitas: Number(kapasitas) });
  return (
    <SaveModal
      onClose={onClose}
      title={pipa ? "Edit Pipa" : "Tambah Pipa"}
      save={() => (pipa ? api.patch(`${url}/pipas/${pipa.id}`, body()) : api.post(`${url}/pipas`, body()))}
      successMessage={pipa ? "Pipa diperbarui" : "Pipa ditambahkan"}
    >
      <FormField label="Nama Pipa" htmlFor="nama-pipa">
        <Input id="nama-pipa" required maxLength={100} value={nama} onChange={(e) => setNama(e.target.value)} />
      </FormField>
      <FormField label="Kapasitas" htmlFor="kapasitas">
        <Input
          id="kapasitas"
          type="number"
          required
          min={1}
          max={100000}
          step={1}
          value={kapasitas}
          onChange={(e) => setKapasitas(e.target.value)}
        />
      </FormField>
    </SaveModal>
  );
}

function FlockName({ url, current, onClose }: { url: string; current: string; onClose: () => void }) {
  const [nama, setNama] = useState(current);
  return (
    <SaveModal onClose={onClose} title="Edit Flock" save={() => api.patch(url, { nama })} successMessage="Flock diperbarui">
      <FormField label="Nama Flock" htmlFor="nama-flock">
        <Input id="nama-flock" required maxLength={100} value={nama} onChange={(e) => setNama(e.target.value)} />
      </FormField>
    </SaveModal>
  );
}

export function FlockDetailPage({ kandangId, flockId }: { kandangId: number; flockId: number }) {
  const { data: flock, isError } = useFlock(kandangId, flockId);
  const rename = useModal<never>();
  const form = useModal<Pipa>();
  const remove = useModal<Pipa>();
  const url = `/master-kandang/kandang/${kandangId}/flocks/${flockId}`;

  if (!flock) return <p className="text-muted-foreground">{isError ? "Gagal memuat flock." : "Loading…"}</p>;

  const deleting = remove.state?.item;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" asChild>
          <a href={`#/master-kandang/kandang/${kandangId}`}>Kembali</a>
        </Button>
        <Button variant="outline" className="ml-auto" onClick={() => rename.open()}>
          Edit
        </Button>
        <Button onClick={() => form.open()}>Tambah Pipa</Button>
      </div>
      <InfoCard kandang={flock.kandang} extra={["Nama Flock", flock.nama]} />
      <Card>
        <CardHeader>
          <CardTitle>Daftar Pipa pada Flock</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-14">No.</TableHead>
                <TableHead>Nama Pipa</TableHead>
                <TableHead>Kapasitas</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flock.pipas.map((pipa, index) => (
                <TableRow key={pipa.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>{pipa.nama}</TableCell>
                  <TableCell>{formatNumber(pipa.kapasitas)}</TableCell>
                  <TableCell className="flex justify-end gap-1">
                    <Button size="icon-sm" variant="ghost" aria-label={`Edit ${pipa.nama}`} title="Edit" onClick={() => form.open(pipa)}>
                      <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
                    </Button>
                    <Button size="icon-sm" variant="destructive" aria-label={`Delete ${pipa.nama}`} title="Delete" onClick={() => remove.open(pipa)}>
                      <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!flock.pipas.length && (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground text-center">
                    Belum ada pipa.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {rename.state && <FlockName url={url} current={flock.nama} onClose={rename.close} />}
      {form.state && <PipaForm url={url} pipa={form.state.item} onClose={form.close} />}
      {deleting && (
        <SaveModal
          onClose={remove.close}
          title="Delete pipa"
          description={`Delete ${deleting.nama}? This cannot be undone.`}
          save={() => api.delete(`${url}/pipas/${deleting.id}`)}
          successMessage="Pipa dihapus"
          destructive
        />
      )}
    </>
  );
}
