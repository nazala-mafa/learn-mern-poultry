import { useState, useSyncExternalStore, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Add01Icon, Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api, uploadFile } from "@/lib/api";
import { useCan } from "@/lib/permissions";
import { useKandangList } from "@/lib/queries";
import { subscribeHash } from "@/lib/table-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FormField } from "@/components/form-modal";
import { today } from "../treatment/month";
import { errorMessage, Message, OptionSelect, dateLabel } from "../pemberian-pakan/shared";
import { formatNumber, SaveModal, useModal } from "../master-kandang/kandang/shared";
import { dateColumn, ListCard, numberColumn, QUERY_KEY, textColumn, usePopulasiGet } from "./shared";
import { NumberInput } from "@/components/number-input";
import { t } from "@/lib/i18n";

const LIST_HREF = "#/pengadaan-ayam";

type Row = {
  id: number;
  tanggal: string;
  kandang: string;
  pencatat: string | null;
  umurAyam: number;
  penyesuaianHari: number;
  kondisiAyam: string;
  catatan: string | null;
  jumlahDatang: number;
  jumlahMati: number;
  jumlahSakit: number;
  jumlahMasuk: number;
};

type Berkas = { jenis: "SUPPLIER" | "DOKUMENTASI"; nama: string; uri: string };

type Detail = Row & {
  distribusi: { pipaId: number; jumlahAyam: number }[];
  pipas: { id: number; nama: string; flock: string; kapasitas: number; locked: boolean }[];
  berkas: Berkas[];
};

/** `#/pengadaan-ayam`, `/baru` and `/:id`. */
export function PengadaanPage() {
  const path = useSyncExternalStore(subscribeHash, () => window.location.hash.split("?")[0]);
  const can = useCan();
  if (path === `${LIST_HREF}/baru`) return can("populasi.create") ? <CreateForm /> : <Message>{t.common.forbidden}</Message>;
  const [, id] = path.match(/^#\/pengadaan-ayam\/(\d+)$/) ?? [];
  if (id) return <DetailPage key={id} id={Number(id)} />;
  return <List />;
}

function List() {
  const can = useCan();
  const removing = useModal<Row>();
  return (
    <ListCard<Row>
      url="/pengadaan-ayam"
      title={t.chicken.procurement}
      description={t.chicken.procurementDesc}
      columns={[
        dateColumn(),
        textColumn("pencatat", t.chicken.recorder, (r) => r.pencatat),
        numberColumn("umurAyam", t.chicken.ageWeeks, (r) => r.umurAyam),
        textColumn("kondisi", t.chicken.condition, (r) => r.kondisiAyam),
        numberColumn("jumlahDatang", t.chicken.arrived, (r) => r.jumlahDatang),
        numberColumn("jumlahMati", t.chicken.dead, (r) => r.jumlahMati),
        numberColumn("jumlahSakit", t.chicken.sick, (r) => r.jumlahSakit),
        numberColumn("jumlahMasuk", t.chicken.housed, (r) => r.jumlahMasuk),
        textColumn("catatan", t.chicken.note, (r) => r.catatan),
      ]}
      button={
        can("populasi.create") && (
          <Button asChild>
            <a href={`${LIST_HREF}/baru`}>
              <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
              {t.common.add(t.chicken.procurement)}
            </a>
          </Button>
        )
      }
      actions={(row) => {
        const name = `${row.kandang} ${dateLabel(row.tanggal)}`;
        return (
          <>
            <Button size="icon-sm" variant="ghost" asChild>
              <a href={`${LIST_HREF}/${row.id}`} aria-label={t.common.detailName(name)} title={t.common.detail}>
                <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
              </a>
            </Button>
            {can("populasi.delete") && (
              <Button size="icon-sm" variant="ghost" aria-label={t.common.deleteName(name)} title={t.common.delete} onClick={() => removing.open(row)}>
                <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
              </Button>
            )}
          </>
        );
      }}
    >
      {removing.state?.item && (
        <SaveModal
          queryKey={QUERY_KEY}
          destructive
          title={t.common.deleteName(t.chicken.procurement)}
          description={t.common.deleteConfirm(`${removing.state.item.kandang} ${dateLabel(removing.state.item.tanggal)}`)}
          successMessage={t.common.deleted}
          save={() => api.delete(`/pengadaan-ayam/${removing.state?.item?.id}`)}
          onClose={removing.close}
        />
      )}
    </ListCard>
  );
}

function CreateForm() {
  const queryClient = useQueryClient();
  const kandang = useKandangList({});
  const [kandangId, setKandangId] = useState("");
  const [values, setValues] = useState({
    tanggal: today(),
    umurAyam: "",
    penyesuaianHari: "0",
    jumlahDatang: "",
    jumlahSakit: "0",
    jumlahMati: "0",
    kondisiAyam: "",
    catatan: "",
  });

  const save = useMutation({
    mutationFn: async () =>
      (
        await api.post<Detail>("/pengadaan-ayam", {
          kandangId: Number(kandangId),
          tanggal: values.tanggal,
          umurAyam: Number(values.umurAyam),
          penyesuaianHari: Number(values.penyesuaianHari),
          jumlahDatang: Number(values.jumlahDatang),
          jumlahSakit: Number(values.jumlahSakit),
          jumlahMati: Number(values.jumlahMati),
          kondisiAyam: values.kondisiAyam,
          catatan: values.catatan || null,
        })
      ).data,
    onSuccess: async ({ id }) => {
      toast.success(t.common.saved);
      await queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      // Distribution and files are filled in next.
      window.location.hash = `${LIST_HREF}/${id}`;
    },
    onError: (err) => toast.error(errorMessage(err, t.common.saveFailed)),
  });

  const set = (key: keyof typeof values) => (value: string) => setValues((v) => ({ ...v, [key]: value }));

  const field = (key: keyof typeof values, label: string, type = "text") => (
    <FormField label={label} htmlFor={key}>
      <Input id={key} type={type} required={key !== "catatan"} value={values[key]} onChange={(e) => set(key)(e.target.value)} />
    </FormField>
  );

  const numberField = (key: keyof typeof values, label: string, limits: { min?: number; allowNegative?: boolean } = { min: 0 }) => (
    <FormField label={label} htmlFor={key}>
      <NumberInput id={key} required {...limits} value={values[key]} onValueChange={set(key)} />
    </FormField>
  );

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        save.mutate();
      }}
      className="grid gap-4"
    >
      <Card>
        <CardHeader>
          <CardTitle>{t.common.add(t.chicken.procurement)}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {field("tanggal", t.chicken.arrivalDate, "date")}
          <OptionSelect id="kandang" label={t.nav.kandang} options={kandang.data?.data ?? []} value={kandangId} onChange={setKandangId} />
          {numberField("umurAyam", t.chicken.ageWeeks)}
          {numberField("penyesuaianHari", t.chicken.ageAdjust, { allowNegative: true })}
          {numberField("jumlahDatang", t.chicken.arrived, { min: 1 })}
          {numberField("jumlahSakit", t.chicken.sick)}
          {numberField("jumlahMati", t.chicken.dead)}
          {field("kondisiAyam", t.chicken.condition)}
          {field("catatan", t.chicken.note)}
        </CardContent>
      </Card>
      <div className="flex justify-end gap-2">
        <Button variant="outline" asChild>
          <a href={LIST_HREF}>{t.common.back}</a>
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? t.common.saving : t.common.save}
        </Button>
      </div>
    </form>
  );
}

function DetailPage({ id }: { id: number }) {
  const detail = usePopulasiGet<Detail>(`/pengadaan-ayam/${id}`);
  if (!detail.data) return <Message>{detail.isError ? t.common.notFound : t.common.loading}</Message>;
  return <EditForm data={detail.data} />;
}

/** The arrival figures, plus the editable distribution and files. */
function EditForm({ data }: { data: Detail }) {
  const queryClient = useQueryClient();
  const canUpdate = useCan()("populasi.update");
  const [kondisiAyam, setKondisi] = useState(data.kondisiAyam);
  const [catatan, setCatatan] = useState(data.catatan ?? "");
  const [amounts, setAmounts] = useState<Record<number, string>>(() =>
    Object.fromEntries(data.distribusi.map((d) => [d.pipaId, String(d.jumlahAyam)])),
  );
  const [berkas, setBerkas] = useState(data.berkas);
  const [uploading, setUploading] = useState(false);

  const housed = Object.values(amounts).reduce((sum, v) => sum + Number(v), 0);

  const save = useMutation({
    mutationFn: () =>
      api.put(`/pengadaan-ayam/${data.id}`, {
        kondisiAyam,
        catatan: catatan || null,
        distribusi: Object.entries(amounts)
          .filter(([, v]) => Number(v) > 0)
          .map(([pipaId, v]) => ({ pipaId: Number(pipaId), jumlahAyam: Number(v) })),
        berkas,
      }),
    onSuccess: async () => {
      toast.success(t.common.saved);
      await queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      window.location.hash = LIST_HREF;
    },
    onError: (err) => toast.error(errorMessage(err, t.common.saveFailed)),
  });

  const upload = async (jenis: Berkas["jenis"], e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { uri } = await uploadFile(file);
      setBerkas((list) => [...list, { jenis, nama: file.name.slice(0, 255), uri }]);
    } catch (err) {
      toast.error(errorMessage(err, t.common.saveFailed));
    } finally {
      input.value = "";
      setUploading(false);
    }
  };

  const files = (jenis: Berkas["jenis"], title: string, accept: string) => (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2">
        {berkas.map((b, index) =>
          b.jenis !== jenis ? null : (
            <div key={b.uri} className="flex items-center gap-2">
              <Input
                aria-label={t.chicken.fileName}
                required
                disabled={!canUpdate}
                value={b.nama}
                onChange={(e) => setBerkas((list) => list.map((x, i) => (i === index ? { ...x, nama: e.target.value } : x)))}
              />
              <Button variant="outline" asChild>
                {/* Stored URIs start with /api, which the API base URL already ends with. */}
                <a href={`${api.defaults.baseURL}${b.uri.replace(/^\/api/, "")}`} target="_blank" rel="noreferrer">
                  {t.common.detail}
                </a>
              </Button>
              {canUpdate && (
                <Button type="button" size="icon-sm" variant="ghost" aria-label={t.common.deleteName(b.nama)} onClick={() => setBerkas((list) => list.filter((_, i) => i !== index))}>
                  <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
                </Button>
              )}
            </div>
          ),
        )}
        {!canUpdate && !berkas.some((b) => b.jenis === jenis) && <p className="text-muted-foreground text-sm">{t.common.noData}</p>}
        {canUpdate && <Input type="file" accept={accept} aria-label={`${t.chicken.addFile} ${title}`} disabled={uploading} onChange={(e) => upload(jenis, e)} />}
      </CardContent>
    </Card>
  );

  const facts: [string, string | number][] = [
    [t.chicken.arrivalDate, dateLabel(data.tanggal)],
    [t.nav.kandang, data.kandang],
    [t.chicken.recorder, data.pencatat ?? "–"],
    [t.chicken.ageWeeks, data.umurAyam],
    [t.chicken.ageAdjust, data.penyesuaianHari],
    [t.chicken.arrived, formatNumber(data.jumlahDatang)],
    [t.chicken.dead, formatNumber(data.jumlahMati)],
    [t.chicken.sick, formatNumber(data.jumlahSakit)],
    [t.chicken.housed, formatNumber(housed)],
    [t.chicken.remaining, formatNumber(data.jumlahDatang - housed)],
  ];

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        save.mutate();
      }}
      className="grid min-w-0 gap-4"
    >
      <Card>
        <CardHeader>
          <CardTitle>{t.common.detailName(t.chicken.procurement)}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <dl className="grid gap-3 sm:grid-cols-5">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground text-sm">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t.chicken.condition} htmlFor="kondisi">
              <Input id="kondisi" required disabled={!canUpdate} value={kondisiAyam} onChange={(e) => setKondisi(e.target.value)} />
            </FormField>
            <FormField label={t.chicken.note} htmlFor="catatan">
              <Input id="catatan" disabled={!canUpdate} value={catatan} onChange={(e) => setCatatan(e.target.value)} />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>{t.chicken.distribution}</CardTitle>
        </CardHeader>
        <CardContent>
          {data.pipas.length === 0 ? (
            <Message>{t.feeding.noPipe}</Message>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.flock.label}</TableHead>
                  <TableHead>{t.chicken.pipe}</TableHead>
                  <TableHead>{t.chicken.capacity}</TableHead>
                  <TableHead>{t.chicken.housed}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.pipas.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.flock}</TableCell>
                    <TableCell>{p.nama}</TableCell>
                    <TableCell>{formatNumber(p.kapasitas)}</TableCell>
                    <TableCell>
                      <NumberInput
                        min={0}
                        max={p.kapasitas}
                        className="w-28"
                        aria-label={`${t.chicken.housed} ${p.nama}`}
                        title={p.locked ? t.chicken.locked : undefined}
                        disabled={p.locked || !canUpdate}
                        value={amounts[p.id] ?? ""}
                        onValueChange={(v) => setAmounts((a) => ({ ...a, [p.id]: v }))}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {files("SUPPLIER", t.chicken.supplierFiles, "application/pdf,image/jpeg,image/png")}
      {files("DOKUMENTASI", t.chicken.documentation, "image/jpeg,image/png")}

      <div className="flex justify-end gap-2">
        <Button variant="outline" asChild>
          <a href={LIST_HREF}>{t.common.back}</a>
        </Button>
        {canUpdate && (
          <Button type="submit" disabled={save.isPending || uploading}>
            {save.isPending ? t.common.saving : t.common.save}
          </Button>
        )}
      </div>
    </form>
  );
}
