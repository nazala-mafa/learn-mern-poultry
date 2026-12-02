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

type Flock = KandangDetail["flocks"][number];

function FlockForm({ kandangId, flock, onClose }: { kandangId: number; flock: Flock | null; onClose: () => void }) {
  const [nama, setNama] = useState(flock?.nama ?? "");
  const url = `/master-kandang/kandang/${kandangId}/flocks`;
  return (
    <SaveModal
      onClose={onClose}
      title={flock ? "Edit Flock" : "Tambah Flock"}
      save={() => (flock ? api.patch(`${url}/${flock.id}`, { nama }) : api.post(url, { nama }))}
      successMessage={flock ? "Flock diperbarui" : "Flock ditambahkan"}
    >
      <FormField label="Nama Flock" htmlFor="nama-flock">
        <Input id="nama-flock" required maxLength={100} value={nama} onChange={(e) => setNama(e.target.value)} />
      </FormField>
    </SaveModal>
  );
}

export function KandangDetailPage({ id }: { id: number }) {
  const { data: kandang, isError } = useKandang(id);
  const [search, setSearch] = useState("");
  const edit = useModal<never>();
  const form = useModal<Flock>();

  if (!kandang) return <p className="text-muted-foreground">{isError ? "Gagal memuat kandang." : "Loading…"}</p>;

  const flocks = kandang.flocks.filter((f) => f.nama.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" asChild>
          <a href="#/master-kandang/kandang">Kembali</a>
        </Button>
        <Button variant="outline" className="ml-auto" onClick={() => edit.open()}>
          Edit
        </Button>
        <Button onClick={() => form.open()}>Tambah Flock</Button>
      </div>
      <InfoCard
        kandang={kandang}
        extra={["User (Anak Kandang)", kandang.users.map((u) => u.name ?? u.email).join(", ") || "—"]}
      />
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Daftar Flock pada Kandang</CardTitle>
          <Input
            type="search"
            aria-label="Cari flock"
            placeholder="Cari flock…"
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
                <TableHead>Nama Flock</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flocks.map((flock, index) => (
                <TableRow key={flock.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>{flock.nama}</TableCell>
                  <TableCell className="flex justify-end gap-1">
                    <Button size="icon-sm" variant="ghost" asChild>
                      <a href={`#/master-kandang/kandang/${id}/flock/${flock.id}`} aria-label={`Detail ${flock.nama}`} title="Detail">
                        <HugeiconsIcon icon={ViewIcon} strokeWidth={2} />
                      </a>
                    </Button>
                    <Button size="icon-sm" variant="ghost" aria-label={`Edit ${flock.nama}`} title="Edit" onClick={() => form.open(flock)}>
                      <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!flocks.length && (
                <TableRow>
                  <TableCell colSpan={3} className="text-muted-foreground text-center">
                    Belum ada flock.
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
