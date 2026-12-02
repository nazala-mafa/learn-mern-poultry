import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type Master, type PakanDetail, type PakanItem } from "@/lib/api";
import { useKandangList, useMasterList, usePakan, usePakanDraft } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FormField } from "@/components/form-modal";
import { SaveModal } from "../master-kandang/kandang/shared";
import { today } from "../treatment/month";
import { errorMessage, formatKg, LIST_HREF, Message, OptionSelect, UserSelect } from "./shared";
import { t } from "@/lib/i18n";

/** Add (no `id`) or edit the calculation of one kandang and day. */
export function PerhitunganPage({ id }: { id?: number }) {
  const detail = usePakan(id);
  if (id === undefined) return <PerhitunganForm />;
  if (!detail.data) return <Message>{detail.isError ? t.common.notFound : t.common.loading}</Message>;
  return <PerhitunganForm data={detail.data} />;
}

type Values = Record<number, { jumlahAyam: string; perEkor: string }>;

const toValues = (items: PakanItem[]): Values =>
  Object.fromEntries(items.map((i) => [i.pipaId, { jumlahAyam: String(i.jumlahAyam), perEkor: String(i.perEkor) }]));

function PerhitunganForm({ data }: { data?: PakanDetail }) {
  const queryClient = useQueryClient();
  const kandang = useKandangList({});
  const jenisPakan = useMasterList<Master>("jenis-pakan", {});

  const [form, setForm] = useState({
    tanggal: data?.tanggal ?? today(),
    kandangId: data ? String(data.kandangId) : "",
    jenisPakanId: data ? String(data.jenisPakanId) : "",
    userCreatorId: data?.userCreatorId ? String(data.userCreatorId) : "",
    proporsiPagi: String(data?.proporsiPagi ?? ""),
    proporsiSore: String(data?.proporsiSore ?? ""),
    waktuPagi: data?.waktuPagi ?? "",
    waktuSore: data?.waktuSore ?? "",
    catatan: data?.catatan ?? "",
  });
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  // The draft gives the starting rows of a new calculation, and the pipa of one saved without rows.
  const needsDraft = !data?.items.length;
  const draft = usePakanDraft(needsDraft && form.kandangId ? Number(form.kandangId) : undefined, form.tanggal);
  const items = (needsDraft ? draft.data?.items : data.items) ?? [];

  // Only what the user has typed; everything else comes from the rows above.
  const [edits, setEdits] = useState<Values>({});
  const [umurEdit, setUmurEdit] = useState<string | null>(data ? String(data.umurAyam) : null);
  const [bulk, setBulk] = useState("");
  const [duplicating, setDuplicating] = useState(false);

  const umurAyam = umurEdit ?? String(draft.data?.umurAyam ?? "");
  const values: Values = { ...toValues(items), ...edits };
  const setValue = (pipaId: number, key: "jumlahAyam" | "perEkor", value: string) =>
    setEdits((current) => ({ ...current, [pipaId]: { ...values[pipaId], [key]: value } }));

  const pagi = Number(form.proporsiPagi) || 0;
  const sore = Number(form.proporsiSore) || 0;
  const kg = (pipaId: number) => (Number(values[pipaId].jumlahAyam) * Number(values[pipaId].perEkor)) / 1000;
  const totalAyam = items.reduce((sum, i) => sum + Number(values[i.pipaId].jumlahAyam), 0);
  const totalKg = items.reduce((sum, i) => sum + kg(i.pipaId), 0);

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        ...form,
        kandangId: Number(form.kandangId),
        jenisPakanId: Number(form.jenisPakanId),
        userCreatorId: form.userCreatorId ? Number(form.userCreatorId) : null,
        umurAyam: Number(umurAyam),
        proporsiPagi: pagi,
        proporsiSore: sore,
        items: items.map((i) => ({
          pipaId: i.pipaId,
          jumlahAyam: Number(values[i.pipaId].jumlahAyam),
          perEkor: Number(values[i.pipaId].perEkor),
        })),
      };
      return data ? api.put(`/pemberian-pakan/${data.id}/perhitungan`, body) : api.post("/pemberian-pakan", body);
    },
    onSuccess: async () => {
      toast.success(t.feeding.calculationSaved);
      await queryClient.invalidateQueries({ queryKey: ["pakan"] });
      window.location.hash = LIST_HREF;
    },
    onError: (err) => toast.error(errorMessage(err, t.feeding.calculationFailed)),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!items.length) toast.error(t.feeding.noPipeError);
    else if (Math.abs(pagi + sore - 100) > 0.001) toast.error(t.feeding.proportionError);
    else save.mutate();
  };

  const input = (key: "tanggal" | "waktuPagi" | "waktuSore" | "proporsiPagi" | "proporsiSore", label: string, type: string) => (
    <FormField label={label} htmlFor={key}>
      <Input
        id={key}
        type={type}
        required
        {...(type === "number" && { min: 0, max: 100, step: 0.01 })}
        value={form[key]}
        onChange={(e) => set(key)(e.target.value)}
      />
    </FormField>
  );

  return (
    <>
      <form onSubmit={submit} className="grid min-w-0 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>{data ? t.feeding.editTitle : t.feeding.addTitle}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {input("tanggal", t.feeding.feedingDate, "date")}
            <OptionSelect
              id="kandang"
              label={t.nav.kandang}
              disabled={!!data}
              options={kandang.data?.data ?? []}
              value={form.kandangId}
              onChange={(value) => {
                set("kandangId")(value);
                setEdits({});
                setUmurEdit(null);
              }}
            />
            <OptionSelect id="jenis" label={t.nav.feedType} options={jenisPakan.data?.data ?? []} value={form.jenisPakanId} onChange={set("jenisPakanId")} />
            <FormField label={t.feeding.ageWeeks} htmlFor="umur">
              <Input id="umur" type="number" required min={0} max={1000} value={umurAyam} onChange={(e) => setUmurEdit(e.target.value)} />
            </FormField>
            {input("proporsiPagi", t.feeding.morningShare, "number")}
            {input("waktuPagi", t.feeding.morningTime, "time")}
            {input("proporsiSore", t.feeding.eveningShare, "number")}
            {input("waktuSore", t.feeding.eveningTime, "time")}
            <UserSelect id="pencatat" label={t.feeding.recorder} value={form.userCreatorId} onChange={set("userCreatorId")} />
            <FormField label={t.feeding.note} htmlFor="catatan">
              <Input id="catatan" maxLength={500} value={form.catatan} onChange={(e) => set("catatan")(e.target.value)} />
            </FormField>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>{t.feeding.perPipe}</CardTitle>
            <div className="flex gap-2">
              <Input type="number" min={0} aria-label={t.feeding.gramsAll} placeholder={t.feeding.grams} className="w-36" value={bulk} onChange={(e) => setBulk(e.target.value)} />
              <Button
                type="button"
                variant="outline"
                disabled={!bulk || !items.length}
                onClick={() => setEdits(Object.fromEntries(items.map((i) => [i.pipaId, { ...values[i.pipaId], perEkor: bulk }])))}
              >
                {t.feeding.bulkFill}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="min-w-0">
            {items.length === 0 ? (
              <Message>
                {!form.kandangId ? t.feeding.pickKandang : draft.isLoading ? t.common.loading : t.feeding.noPipe}
              </Message>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.flock.label}</TableHead>
                    <TableHead>{t.pipe.label}</TableHead>
                    <TableHead>{t.feeding.chickens}</TableHead>
                    <TableHead>{t.feeding.perHeadGram}</TableHead>
                    <TableHead className="text-right">{t.feeding.perPipeKg}</TableHead>
                    <TableHead className="text-right">{t.feeding.morningPercentKg(pagi)}</TableHead>
                    <TableHead className="text-right">{t.feeding.eveningPercentKg(sore)}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item, index) => (
                    <TableRow key={item.pipaId}>
                      {items[index - 1]?.flockId !== item.flockId && (
                        <TableCell rowSpan={items.filter((i) => i.flockId === item.flockId).length} className="align-top">
                          {item.flock}
                        </TableCell>
                      )}
                      <TableCell>{item.pipa}</TableCell>
                      {(["jumlahAyam", "perEkor"] as const).map((key) => (
                        <TableCell key={key}>
                          <Input
                            type="number"
                            required
                            min={0}
                            step={1}
                            className="w-28"
                            aria-label={(key === "perEkor" ? t.feeding.gramsFor : t.feeding.chickensFor)(item.pipa)}
                            value={values[item.pipaId][key]}
                            onChange={(e) => setValue(item.pipaId, key, e.target.value)}
                          />
                        </TableCell>
                      ))}
                      <TableCell className="text-right tabular-nums">{formatKg(kg(item.pipaId))}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatKg((kg(item.pipaId) * pagi) / 100)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatKg((kg(item.pipaId) * sore) / 100)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={2}>{t.feeding.sum}</TableCell>
                    <TableCell>{formatKg(totalAyam)}</TableCell>
                    <TableCell>{formatKg(totalAyam ? (totalKg * 1000) / totalAyam : 0)} ({t.feeding.average})</TableCell>
                    <TableCell className="text-right">{formatKg(totalKg)}</TableCell>
                    <TableCell className="text-right">{formatKg((totalKg * pagi) / 100)}</TableCell>
                    <TableCell className="text-right">{formatKg((totalKg * sore) / 100)}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-wrap justify-end gap-2">
          {data && (
            <Button type="button" variant="outline" className="mr-auto" onClick={() => setDuplicating(true)}>
              {t.feeding.duplicate}
            </Button>
          )}
          <Button variant="outline" asChild>
            <a href={LIST_HREF}>{t.common.back}</a>
          </Button>
          <Button type="submit" disabled={save.isPending || (needsDraft && draft.isFetching)}>
            {save.isPending ? t.common.saving : t.common.save}
          </Button>
        </div>
      </form>
      {data && duplicating && <DuplicateModal source={data} onClose={() => setDuplicating(false)} />}
    </>
  );
}

function DuplicateModal({ source, onClose }: { source: PakanDetail; onClose: () => void }) {
  const kandang = useKandangList({});
  const [tanggal, setTanggal] = useState("");
  const [kandangId, setKandangId] = useState(String(source.kandangId));

  return (
    <SaveModal
      queryKey="pakan"
      title={t.feeding.duplicateTitle}
      description={t.feeding.duplicateDescription}
      successMessage={t.feeding.duplicated}
      save={async () => {
        const { data } = await api.post<PakanDetail>(`/pemberian-pakan/${source.id}/duplicate`, { tanggal, kandangId: Number(kandangId) });
        window.location.hash = `${LIST_HREF}/${data.id}/perhitungan`;
      }}
      onClose={onClose}
    >
      <FormField label={t.common.date} htmlFor="duplicate-tanggal">
        <Input id="duplicate-tanggal" type="date" required value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
      </FormField>
      <OptionSelect id="duplicate-kandang" label={t.nav.kandang} options={kandang.data?.data ?? []} value={kandangId} onChange={setKandangId} />
    </SaveModal>
  );
}
