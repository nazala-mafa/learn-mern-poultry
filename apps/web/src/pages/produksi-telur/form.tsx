import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type TelurDetail, type TelurJumlah } from "@/lib/api";
import { useKandangList, useTelur, useTelurDraft } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FormField } from "@/components/form-modal";
import { today } from "../treatment/month";
import { errorMessage, formatKg, Message, OptionSelect, UserSelect } from "../pemberian-pakan/shared";
import { LIST_HREF } from "./list";
import { NumberInput } from "@/components/number-input";
import { t } from "@/lib/i18n";

/** Add (no `id`) or edit the harvest of one kandang and day. */
export function TelurFormPage({ id }: { id?: number }) {
  const detail = useTelur(id);
  if (id === undefined) return <TelurForm />;
  if (!detail.data) return <Message>{detail.isError ? t.common.notFound : t.common.loading}</Message>;
  return <TelurForm data={detail.data} />;
}

const COLUMNS: { key: keyof TelurJumlah; label: string; decimals: number }[] = [
  { key: "jumlahBagus", label: t.eggs.goodCount, decimals: 0 },
  { key: "beratBagus", label: t.eggs.goodKg, decimals: 3 },
  { key: "jumlahPutih", label: t.eggs.whiteCount, decimals: 0 },
  { key: "beratPutih", label: t.eggs.whiteKg, decimals: 3 },
  { key: "jumlahReject", label: t.eggs.rejectCount, decimals: 0 },
  { key: "beratReject", label: t.eggs.rejectKg, decimals: 3 },
];

type CountKey = "umurAyam" | "jumlahAyam" | "jumlahAyamPengadaan";

function TelurForm({ data }: { data?: TelurDetail }) {
  const queryClient = useQueryClient();
  const kandang = useKandangList({});
  const [tanggal, setTanggal] = useState(data?.tanggal ?? today());
  const [kandangId, setKandangId] = useState(data ? String(data.kandangId) : "");
  const [userCreatorId, setUserCreatorId] = useState(data?.userCreatorId ? String(data.userCreatorId) : "");

  // The draft gives the starting values of a new record.
  const draft = useTelurDraft(!data && kandangId ? Number(kandangId) : undefined, tanggal);
  const items = (data ?? draft.data)?.items ?? [];

  // Only what the user has typed; everything else comes from the record or the draft.
  const [counts, setCounts] = useState<Partial<Record<CountKey, string>>>({});
  const [edits, setEdits] = useState<Record<string, string>>({});

  const count = (key: CountKey) => counts[key] ?? String((data ?? draft.data)?.[key] ?? "");
  const value = (flockId: number, key: keyof TelurJumlah) =>
    edits[`${flockId}:${key}`] ?? String(items.find((i) => i.flockId === flockId)?.[key] || "");
  const total = (key: keyof TelurJumlah) => items.reduce((sum, i) => sum + Number(value(i.flockId, key)), 0);

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        tanggal,
        kandangId: Number(kandangId),
        userCreatorId: userCreatorId ? Number(userCreatorId) : null,
        umurAyam: Number(count("umurAyam")),
        jumlahAyam: Number(count("jumlahAyam")),
        jumlahAyamPengadaan: Number(count("jumlahAyamPengadaan")),
        items: items.map((i) => ({
          flockId: i.flockId,
          ...Object.fromEntries(COLUMNS.map(({ key }) => [key, Number(value(i.flockId, key))])),
        })),
      };
      return data ? api.put(`/produksi-telur/${data.id}`, body) : api.post("/produksi-telur", body);
    },
    onSuccess: async () => {
      toast.success(t.common.saved);
      await queryClient.invalidateQueries({ queryKey: ["telur"] });
      window.location.hash = LIST_HREF;
    },
    onError: (err) => toast.error(errorMessage(err, t.common.saveFailed)),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!items.length) toast.error(t.eggs.noFlock);
    else save.mutate();
  };

  const countInput = (key: CountKey, label: string) => (
    <FormField label={label} htmlFor={key}>
      <NumberInput
        id={key}
        required
        min={0}
        value={count(key)}
        onValueChange={(v) => setCounts((c) => ({ ...c, [key]: v }))}
      />
    </FormField>
  );

  return (
    <form onSubmit={submit} className="grid min-w-0 gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{data ? t.eggs.editTitle : t.eggs.add}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField label={t.eggs.productionDate} htmlFor="tanggal">
            <Input id="tanggal" type="date" required value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </FormField>
          <OptionSelect
            id="kandang"
            label={t.nav.kandang}
            disabled={!!data}
            options={kandang.data?.data ?? []}
            value={kandangId}
            onChange={(next) => {
              setKandangId(next);
              setCounts({});
              setEdits({});
            }}
          />
          {countInput("umurAyam", t.feeding.ageWeeks)}
          {countInput("jumlahAyam", t.feeding.chickens)}
          {countInput("jumlahAyamPengadaan", t.eggs.procured)}
          <UserSelect id="pencatat" label={t.feeding.recorder} value={userCreatorId} onChange={setUserCreatorId} />
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>{t.eggs.perFlock}</CardTitle>
        </CardHeader>
        <CardContent className="min-w-0">
          {items.length === 0 ? (
            <Message>{!kandangId ? t.feeding.pickKandang : draft.isLoading ? t.common.loading : t.eggs.noFlock}</Message>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.flock.label}</TableHead>
                  {COLUMNS.map((c) => (
                    <TableHead key={c.key}>{c.label}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.flockId}>
                    <TableCell>{item.flock}</TableCell>
                    {COLUMNS.map(({ key, label, decimals }) => (
                      <TableCell key={key}>
                        <NumberInput
                          min={0}
                          decimals={decimals}
                          placeholder="0"
                          className="w-28"
                          aria-label={`${label} ${item.flock}`}
                          value={value(item.flockId, key)}
                          onValueChange={(v) => setEdits((current) => ({ ...current, [`${item.flockId}:${key}`]: v }))}
                        />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell>{t.common.total}</TableCell>
                  {COLUMNS.map(({ key }) => (
                    <TableCell key={key} className="tabular-nums">
                      {formatKg(total(key))}
                    </TableCell>
                  ))}
                </TableRow>
              </TableFooter>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" asChild>
          <a href={LIST_HREF}>{t.common.back}</a>
        </Button>
        <Button type="submit" disabled={save.isPending || (!data && draft.isFetching)}>
          {save.isPending ? t.common.saving : t.common.save}
        </Button>
      </div>
    </form>
  );
}
