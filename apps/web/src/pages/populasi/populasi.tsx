import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Add01Icon, Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api } from "@/lib/api";
import { useCan } from "@/lib/permissions";
import { useKandangList } from "@/lib/queries";
import { subscribeHash } from "@/lib/table-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormField } from "@/components/form-modal";
import { today } from "../treatment/month";
import { dateLabel, errorMessage, Message, OptionSelect } from "../pemberian-pakan/shared";
import { formatNumber, SaveModal, useModal } from "../master-kandang/kandang/shared";
import { dateColumn, ListCard, numberColumn, QUERY_KEY, usePopulasiGet } from "./shared";
import { NumberInput } from "@/components/number-input";
import { t } from "@/lib/i18n";

const LIST_HREF = "#/populasi-ayam";
const RECAP_HREF = `${LIST_HREF}/rekap`;

type Totals = {
  tanggal: string;
  kandangId: number;
  kandang: string;
  umurAyam: number;
  sehat: number;
  mati: number;
  afkir: number;
  masukKarantina: number;
  keluarKarantina: number;
};

type Row = Totals & { editable: boolean };

type Recap = Totals & {
  akumulasiMati: number;
  persenMati: number | null;
  akumulasiAfkir: number;
  persenAfkir: number | null;
  akumulasiMatiAfkir: number;
  persenMatiAfkir: number | null;
  standarMatiAfkir: number | null;
};

type Item = {
  flock: string;
  pipaId: number;
  pipa: string;
  sehatSebelum: number;
  ayamMati: number;
  ayamAfkir: number;
  masukKarantina: number;
  keluarKarantina: number;
  pindah: { tujuanPipaId: number; jumlah: number } | null;
};

type Day = {
  kandang: string;
  umurAyam: number | null;
  karantinaSebelum: number;
  exists: boolean;
  editable: boolean;
  items: Item[];
};

/** `#/populasi-ayam`, `/rekap`, `/baru` and `/:kandangId/:tanggal`. */
export function PopulasiPage() {
  const path = useSyncExternalStore(subscribeHash, () => window.location.hash.split("?")[0]);
  const can = useCan();
  if (path === `${LIST_HREF}/baru`) return can("populasi.create") ? <NewDay /> : <Message>{t.common.forbidden}</Message>;
  const [, kandangId, tanggal] = path.match(/^#\/populasi-ayam\/(\d+)\/(\d{4}-\d{2}-\d{2})$/) ?? [];
  if (kandangId) return <DayForm key={path} kandangId={Number(kandangId)} tanggal={tanggal} />;

  const recap = path === RECAP_HREF;
  return (
    <Tabs value={recap ? "recap" : "records"} onValueChange={(v) => (window.location.hash = v === "recap" ? RECAP_HREF : LIST_HREF)} className="min-w-0">
      <TabsList>
        <TabsTrigger value="records">{t.chicken.recordsTab}</TabsTrigger>
        <TabsTrigger value="recap">{t.chicken.recapTab}</TabsTrigger>
      </TabsList>
      <TabsContent value="records" className="min-w-0">
        <Records />
      </TabsContent>
      <TabsContent value="recap" className="min-w-0">
        <RecapList />
      </TabsContent>
    </Tabs>
  );
}

function Records() {
  const can = useCan();
  const removing = useModal<Row>();
  return (
    <ListCard<Row>
      url="/populasi-ayam"
      title={t.chicken.population}
      description={t.chicken.populationDesc}
      columns={[
        dateColumn(),
        numberColumn("umurAyam", t.chicken.ageWeeks, (r) => r.umurAyam),
        numberColumn("sehat", t.chicken.healthy, (r) => r.sehat),
        numberColumn("mati", t.chicken.deaths, (r) => r.mati),
        numberColumn("afkir", t.chicken.cull, (r) => r.afkir),
        numberColumn("masuk", t.chicken.quarantineIn, (r) => r.masukKarantina),
        numberColumn("keluar", t.chicken.quarantineOut, (r) => r.keluarKarantina),
      ]}
      button={
        can("populasi.create") && (
          <Button asChild>
            <a href={`${LIST_HREF}/baru`}>
              <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
              {t.common.add(t.chicken.population)}
            </a>
          </Button>
        )
      }
      actions={(row) => {
        const name = `${row.kandang} ${dateLabel(row.tanggal)}`;
        return (
          <>
            <Button size="icon-sm" variant="ghost" asChild>
              <a href={`${LIST_HREF}/${row.kandangId}/${row.tanggal}`} aria-label={t.common.detailName(name)} title={t.common.detail}>
                <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
              </a>
            </Button>
            {can("populasi.delete") && row.editable && (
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
          title={t.common.deleteName(t.chicken.population)}
          description={t.common.deleteConfirm(`${removing.state.item.kandang} ${dateLabel(removing.state.item.tanggal)}`)}
          successMessage={t.common.deleted}
          save={() => api.delete(`/populasi-ayam/${removing.state?.item?.kandangId}/${removing.state?.item?.tanggal}`)}
          onClose={removing.close}
        />
      )}
    </ListCard>
  );
}

function RecapList() {
  return (
    <ListCard<Recap>
      url="/populasi-ayam/rekap"
      title={`${t.chicken.recapTab} ${t.chicken.population}`}
      description={t.chicken.populationDesc}
      columns={[
        dateColumn(),
        numberColumn("umurAyam", t.chicken.ageWeeks, (r) => r.umurAyam),
        numberColumn("mati", t.chicken.deaths, (r) => r.mati),
        numberColumn("akumulasiMati", t.chicken.totalDeaths, (r) => r.akumulasiMati),
        numberColumn("persenMati", t.chicken.deathRate, (r) => r.persenMati, "%"),
        numberColumn("afkir", t.chicken.cull, (r) => r.afkir),
        numberColumn("akumulasiAfkir", t.chicken.totalCulled, (r) => r.akumulasiAfkir),
        numberColumn("persenAfkir", t.chicken.cullRate, (r) => r.persenAfkir, "%"),
        numberColumn("akumulasiMatiAfkir", t.chicken.totalLoss, (r) => r.akumulasiMatiAfkir),
        numberColumn("persenMatiAfkir", t.chicken.lossRate, (r) => r.persenMatiAfkir, "%"),
        numberColumn("standar", t.chicken.lossStandard, (r) => r.standarMatiAfkir, "%"),
        numberColumn("masuk", t.chicken.quarantineIn, (r) => r.masukKarantina),
        numberColumn("keluar", t.chicken.quarantineOut, (r) => r.keluarKarantina),
        numberColumn("sehat", t.chicken.healthy, (r) => r.sehat),
      ]}
    />
  );
}

/** Pick the kandang and day first; the pipa table follows. */
function NewDay() {
  const kandang = useKandangList({});
  const [kandangId, setKandangId] = useState("");
  const [tanggal, setTanggal] = useState(today());
  return (
    <div className="grid min-w-0 gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{t.common.add(t.chicken.population)}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <OptionSelect id="kandang" label={t.nav.kandang} options={kandang.data?.data ?? []} value={kandangId} onChange={setKandangId} />
          <FormField label={t.common.date} htmlFor="tanggal">
            <Input id="tanggal" type="date" required value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </FormField>
        </CardContent>
      </Card>
      {kandangId && tanggal ? (
        <DayForm key={`${kandangId}:${tanggal}`} kandangId={Number(kandangId)} tanggal={tanggal} isNew />
      ) : (
        <Message>{t.chicken.pickDay}</Message>
      )}
    </div>
  );
}

function DayForm({ kandangId, tanggal, isNew = false }: { kandangId: number; tanggal: string; isNew?: boolean }) {
  const day = usePopulasiGet<Day>(`/populasi-ayam/${kandangId}/${tanggal}`);
  if (!day.data) return <Message>{day.isError ? t.common.notFound : t.common.loading}</Message>;
  return <PipaTable data={day.data} url={`/populasi-ayam/${kandangId}/${tanggal}`} tanggal={tanggal} isNew={isNew} />;
}

type CountKey = "ayamMati" | "ayamAfkir" | "masukKarantina" | "keluarKarantina";

const COUNTS: { key: CountKey; label: string }[] = [
  { key: "ayamMati", label: t.chicken.deaths },
  { key: "ayamAfkir", label: t.chicken.cull },
  { key: "masukKarantina", label: t.chicken.quarantineIn },
  { key: "keluarKarantina", label: t.chicken.quarantineOut },
];

function PipaTable({ data, url, tanggal, isNew }: { data: Day; url: string; tanggal: string; isNew: boolean }) {
  const can = useCan();
  const queryClient = useQueryClient();
  const [rows, setRows] = useState(() =>
    data.items.map((i) => ({
      ...i,
      tujuan: i.pindah ? String(i.pindah.tujuanPipaId) : "",
      jumlahPindah: i.pindah?.jumlah ?? 0,
    })),
  );

  const blocked = !data.editable
    ? t.chicken.notLatest
    : isNew && data.exists
      ? t.chicken.alreadyRecorded
      : data.umurAyam === null
        ? t.chicken.noArrival
        : null;
  const readOnly = !!blocked || !can(isNew ? "populasi.create" : "populasi.update") || (!isNew && !data.exists);

  const moved = (r: (typeof rows)[number]) => (r.tujuan ? r.jumlahPindah : 0);
  const after = (r: (typeof rows)[number]) =>
    r.sehatSebelum - r.ayamMati - r.ayamAfkir - r.masukKarantina + r.keluarKarantina - moved(r) +
    rows.reduce((sum, other) => sum + (other.tujuan === String(r.pipaId) ? moved(other) : 0), 0);
  const total = (value: (r: (typeof rows)[number]) => number) => formatNumber(rows.reduce((sum, r) => sum + value(r), 0));
  const update = (pipaId: number, patch: Partial<(typeof rows)[number]>) =>
    setRows((list) => list.map((r) => (r.pipaId === pipaId ? { ...r, ...patch } : r)));

  const save = useMutation({
    mutationFn: () => {
      const body = {
        items: rows.map((r) => ({
          pipaId: r.pipaId,
          ayamMati: r.ayamMati,
          ayamAfkir: r.ayamAfkir,
          masukKarantina: r.masukKarantina,
          keluarKarantina: r.keluarKarantina,
          pindah: r.tujuan && r.jumlahPindah > 0 ? { tujuanPipaId: Number(r.tujuan), jumlah: r.jumlahPindah } : null,
        })),
      };
      return isNew ? api.post(url, body) : api.put(url, body);
    },
    onSuccess: async () => {
      toast.success(t.common.saved);
      await queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      window.location.hash = LIST_HREF;
    },
    onError: (err) => toast.error(errorMessage(err, t.common.saveFailed)),
  });

  const numberInput = (label: string, value: number, onChange: (n: number) => void) => (
    <NumberInput
      min={0}
      className="w-24"
      aria-label={label}
      disabled={readOnly}
      value={value ? String(value) : ""}
      placeholder="0"
      onValueChange={(v) => onChange(Number(v))}
    />
  );

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        save.mutate();
      }}
      className="grid min-w-0 gap-4"
    >
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>
            {data.kandang} · {dateLabel(tanggal)}
          </CardTitle>
          <p className="text-muted-foreground text-sm">
            {t.chicken.ageWeeks}: {data.umurAyam ?? "–"} · {t.chicken.inQuarantine}: {formatNumber(data.karantinaSebelum)}
          </p>
          {blocked && <p className="text-destructive text-sm">{blocked}</p>}
        </CardHeader>
        <CardContent className="min-w-0">
          {rows.length === 0 ? (
            <Message>{t.feeding.noPipe}</Message>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.flock.label}</TableHead>
                  <TableHead>{t.chicken.pipe}</TableHead>
                  <TableHead>{t.chicken.before}</TableHead>
                  <TableHead>{t.chicken.after}</TableHead>
                  {COUNTS.map((c) => (
                    <TableHead key={c.key}>{c.label}</TableHead>
                  ))}
                  <TableHead>{t.chicken.moveTo}</TableHead>
                  <TableHead>{t.chicken.moveCount}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.pipaId}>
                    <TableCell>{r.flock}</TableCell>
                    <TableCell>{r.pipa}</TableCell>
                    <TableCell className="tabular-nums">{formatNumber(r.sehatSebelum)}</TableCell>
                    <TableCell className={`tabular-nums ${after(r) < 0 ? "text-destructive" : ""}`}>{formatNumber(after(r))}</TableCell>
                    {COUNTS.map((c) => (
                      <TableCell key={c.key}>{numberInput(`${c.label} ${r.pipa}`, r[c.key], (n) => update(r.pipaId, { [c.key]: n }))}</TableCell>
                    ))}
                    <TableCell>
                      <select
                        className="border-input bg-background h-9 rounded-md border px-2 text-sm disabled:opacity-50"
                        aria-label={`${t.chicken.moveTo} ${r.pipa}`}
                        disabled={readOnly}
                        value={r.tujuan}
                        onChange={(e) => update(r.pipaId, { tujuan: e.target.value })}
                      >
                        <option value="">–</option>
                        {rows
                          .filter((o) => o.pipaId !== r.pipaId)
                          .map((o) => (
                            <option key={o.pipaId} value={o.pipaId}>
                              {o.pipa}
                            </option>
                          ))}
                      </select>
                    </TableCell>
                    <TableCell>{numberInput(`${t.chicken.moveCount} ${r.pipa}`, r.jumlahPindah, (n) => update(r.pipaId, { jumlahPindah: n }))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={2}>{t.common.total}</TableCell>
                  <TableCell>{total((r) => r.sehatSebelum)}</TableCell>
                  <TableCell>{total(after)}</TableCell>
                  {COUNTS.map((c) => (
                    <TableCell key={c.key}>{total((r) => r[c.key])}</TableCell>
                  ))}
                  <TableCell colSpan={2} />
                </TableRow>
              </TableFooter>
            </Table>
          )}
        </CardContent>
      </Card>
      <div className="flex justify-end gap-2">
        <Button variant="outline" asChild>
          <a href={LIST_HREF}>{t.common.back}</a>
        </Button>
        {!readOnly && (
          <Button type="submit" disabled={save.isPending || rows.some((r) => after(r) < 0)}>
            {save.isPending ? t.common.saving : t.common.save}
          </Button>
        )}
      </div>
    </form>
  );
}
