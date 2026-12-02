import { useCan } from "@/lib/permissions";
import { useState } from "react";
import { PencilEdit02Icon, ViewIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api, type KandangDetail } from "@/lib/api";
import { useKandang } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/form-modal";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { KandangForm } from "./kandang-form";
import { InfoCard, SaveModal, useModal } from "./shared";
import { t } from "@/lib/i18n";

type Flock = KandangDetail["flocks"][number];

function FlockForm({ kandangId, flock, onClose }: { kandangId: number; flock: Flock | null; onClose: () => void }) {
  const [nama, setNama] = useState(flock?.nama ?? "");
  const url = `/master-kandang/kandang/${kandangId}/flocks`;
  return (
    <SaveModal
      onClose={onClose}
      title={flock ? t.common.editName(t.flock.label) : t.common.add(t.flock.label)}
      save={() => (flock ? api.patch(`${url}/${flock.id}`, { nama }) : api.post(url, { nama }))}
      successMessage={flock ? t.flock.updated : t.flock.added}
    >
      <FormField label={t.flock.name} htmlFor="nama-flock">
        <Input id="nama-flock" required maxLength={100} value={nama} onChange={(e) => setNama(e.target.value)} />
      </FormField>
    </SaveModal>
  );
}

export function KandangDetailPage({ id }: { id: number }) {
  const { data: kandang, isError } = useKandang(id);
  const can = useCan();
  const canUpdate = can("kandang.update");
  const [search, setSearch] = useState("");
  const edit = useModal<never>();
  const form = useModal<Flock>();

  if (!kandang) return <p className="text-muted-foreground">{isError ? t.kandang.loadFailed : t.common.loading}</p>;

  const flocks = kandang.flocks.filter((f) => f.nama.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" asChild>
          <a href="#/master-kandang/kandang">{t.common.back}</a>
        </Button>
        {canUpdate && (
          <>
            <Button variant="outline" className="ml-auto" onClick={() => edit.open()}>
              {t.common.edit}
            </Button>
            <Button onClick={() => form.open()}>{t.common.add(t.flock.label)}</Button>
          </>
        )}
      </div>
      <InfoCard
        kandang={kandang}
        extra={[t.kandang.keeper, kandang.users.map((u) => u.name ?? u.email).join(", ") || "—"]}
      />
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>{t.flock.list}</CardTitle>
          <Input
            type="search"
            aria-label={t.flock.search}
            placeholder={t.flock.searchPlaceholder}
            className="w-full sm:w-64"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-14">No.</TableHead>
                <TableHead>{t.flock.name}</TableHead>
                <TableHead className="text-right">{t.common.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flocks.map((flock, index) => (
                <TableRow key={flock.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>{flock.nama}</TableCell>
                  <TableCell className="flex justify-end gap-1">
                    <Button size="icon-sm" variant="ghost" asChild>
                      <a href={`#/master-kandang/kandang/${id}/flock/${flock.id}`} aria-label={t.common.detailName(flock.nama)} title={t.common.detail}>
                        <HugeiconsIcon icon={ViewIcon} strokeWidth={2} />
                      </a>
                    </Button>
                    {canUpdate && <Button size="icon-sm" variant="ghost" aria-label={t.common.editName(flock.nama)} title={t.common.edit} onClick={() => form.open(flock)}>
                      <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
                    </Button>}
                  </TableCell>
                </TableRow>
              ))}
              {!flocks.length && (
                <TableRow>
                  <TableCell colSpan={3} className="text-muted-foreground text-center">
                    {t.flock.empty}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {edit.state && <KandangForm kandang={kandang} onClose={edit.close} />}
      {form.state && <FlockForm kandangId={id} flock={form.state.item} onClose={form.close} />}
    </>
  );
}
