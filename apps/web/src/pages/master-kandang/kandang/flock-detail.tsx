import { useCan } from "@/lib/permissions";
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
import { NumberInput } from "@/components/number-input";
import { t } from "@/lib/i18n";

function PipaForm({ url, pipa, onClose }: { url: string; pipa: Pipa | null; onClose: () => void }) {
  const [nama, setNama] = useState(pipa?.nama ?? "");
  const [kapasitas, setKapasitas] = useState(pipa ? String(pipa.kapasitas) : "");
  const body = () => ({ nama, kapasitas: Number(kapasitas) });
  return (
    <SaveModal
      onClose={onClose}
      title={pipa ? t.common.editName(t.pipe.label) : t.common.add(t.pipe.label)}
      save={() => (pipa ? api.patch(`${url}/pipas/${pipa.id}`, body()) : api.post(`${url}/pipas`, body()))}
      successMessage={pipa ? t.pipe.updated : t.pipe.added}
    >
      <FormField label={t.pipe.name} htmlFor="nama-pipa">
        <Input id="nama-pipa" required maxLength={100} value={nama} onChange={(e) => setNama(e.target.value)} />
      </FormField>
      <FormField label={t.pipe.capacity} htmlFor="kapasitas">
        <NumberInput
          id="kapasitas"
          required
          min={1}
          max={100000}
          value={kapasitas}
          onValueChange={setKapasitas}
        />
      </FormField>
    </SaveModal>
  );
}

function FlockName({ url, current, onClose }: { url: string; current: string; onClose: () => void }) {
  const [nama, setNama] = useState(current);
  return (
    <SaveModal onClose={onClose} title={t.common.editName(t.flock.label)} save={() => api.patch(url, { nama })} successMessage={t.flock.updated}>
      <FormField label={t.flock.name} htmlFor="nama-flock">
        <Input id="nama-flock" required maxLength={100} value={nama} onChange={(e) => setNama(e.target.value)} />
      </FormField>
    </SaveModal>
  );
}

export function FlockDetailPage({ kandangId, flockId }: { kandangId: number; flockId: number }) {
  const { data: flock, isError } = useFlock(kandangId, flockId);
  const can = useCan();
  const canUpdate = can("kandang.update");
  const rename = useModal<never>();
  const form = useModal<Pipa>();
  const remove = useModal<Pipa>();
  const url = `/master-kandang/kandang/${kandangId}/flocks/${flockId}`;

  if (!flock) return <p className="text-muted-foreground">{isError ? t.flock.loadFailed : t.common.loading}</p>;

  const deleting = remove.state?.item;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" asChild>
          <a href={`#/master-kandang/kandang/${kandangId}`}>{t.common.back}</a>
        </Button>
        {canUpdate && (
          <>
            <Button variant="outline" className="ml-auto" onClick={() => rename.open()}>
              {t.common.edit}
            </Button>
            <Button onClick={() => form.open()}>{t.common.add(t.pipe.label)}</Button>
          </>
        )}
      </div>
      <InfoCard kandang={flock.kandang} extra={[t.flock.name, flock.nama]} />
      <Card>
        <CardHeader>
          <CardTitle>{t.pipe.list}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-14">No.</TableHead>
                <TableHead>{t.pipe.name}</TableHead>
                <TableHead>{t.pipe.capacity}</TableHead>
                <TableHead className="text-right">{t.common.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flock.pipas.map((pipa, index) => (
                <TableRow key={pipa.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>{pipa.nama}</TableCell>
                  <TableCell>{formatNumber(pipa.kapasitas)}</TableCell>
                  <TableCell className="flex justify-end gap-1">
                    {canUpdate && <Button size="icon-sm" variant="ghost" aria-label={t.common.editName(pipa.nama)} title={t.common.edit} onClick={() => form.open(pipa)}>
                      <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
                    </Button>}
                    {can("kandang.delete") && <Button size="icon-sm" variant="destructive" aria-label={t.common.deleteName(pipa.nama)} title={t.common.delete} onClick={() => remove.open(pipa)}>
                      <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
                    </Button>}
                  </TableCell>
                </TableRow>
              ))}
              {!flock.pipas.length && (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground text-center">
                    {t.pipe.empty}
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
          title={t.common.deleteName(t.pipe.label)}
          description={t.common.deleteConfirm(deleting.nama)}
          save={() => api.delete(`${url}/pipas/${deleting.id}`)}
          successMessage={t.pipe.deleted}
          destructive
        />
      )}
    </>
  );
}
