import { useState } from "react";
import { Add01Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api } from "@/lib/api";
import { useCan } from "@/lib/permissions";
import { useKandangList } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form-modal";
import { today } from "../treatment/month";
import { dateLabel, OptionSelect } from "../pemberian-pakan/shared";
import { SaveModal, useModal } from "../master-kandang/kandang/shared";
import { dateColumn, ListCard, numberColumn, QUERY_KEY, textColumn, usePopulasiGet } from "./shared";
import { NumberInput } from "@/components/number-input";
import { t } from "@/lib/i18n";

// [key, label, decimals]
const NUMBERS = [
  ["ayamMati", t.chicken.dead, 0],
  ["ayamAfkir", t.chicken.culled, 0],
  ["pemberianPakan", t.chicken.feed, 2],
  ["sisaPakan", t.chicken.feedLeft, 2],
  ["telurBagus", t.chicken.eggGood, 0],
  ["telurRetak", t.chicken.eggCracked, 0],
  ["telurRusak", t.chicken.eggBroken, 0],
  ["beratBagus", t.chicken.weightGood, 0],
  ["beratRetak", t.chicken.weightCracked, 0],
  ["beratRusak", t.chicken.weightBroken, 0],
  ["jumlahDiobati", t.chicken.treated, 0],
] as const;

const TEXTS = [
  ["pengobatan", t.chicken.treatment],
  ["penyemprotan", t.chicken.spraying],
  ["vaksin", t.chicken.vaccine],
  ["catatan", t.chicken.note],
] as const;

type NumberKey = (typeof NUMBERS)[number][0];
type TextKey = (typeof TEXTS)[number][0];

type Row = Record<NumberKey, number> &
  Record<TextKey, string | null> & {
    id: number;
    tanggal: string;
    kandangId: number;
    kandang: string;
    pencatat: string | null;
    totalAyam: number;
  };

export function KarantinaPage() {
  const can = useCan();
  const modal = useModal<Row>();
  const canUpdate = can("populasi.update");
  return (
    <ListCard<Row>
      url="/ayam-karantina"
      title={t.chicken.quarantine}
      description={t.chicken.quarantineDesc}
      columns={[
        dateColumn(),
        textColumn("pencatat", t.chicken.recorder, (r) => r.pencatat),
        numberColumn("totalAyam", t.chicken.totalQuarantine, (r) => r.totalAyam),
        ...NUMBERS.map(([key, label]) => numberColumn<Row>(key, label, (r) => r[key])),
        ...TEXTS.map(([key, label]) => textColumn<Row>(key, label, (r) => r[key])),
      ]}
      button={
        can("populasi.create") && (
          <Button onClick={() => modal.open()}>
            <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
            {t.common.add(t.chicken.quarantine)}
          </Button>
        )
      }
      actions={
        canUpdate
          ? (row) => (
              <Button size="icon-sm" variant="ghost" aria-label={t.common.editName(`${row.kandang} ${dateLabel(row.tanggal)}`)} title={t.common.edit} onClick={() => modal.open(row)}>
                <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
              </Button>
            )
          : undefined
      }
    >
      {modal.state && <KarantinaModal row={modal.state.item} onClose={modal.close} />}
    </ListCard>
  );
}

function KarantinaModal({ row, onClose }: { row: Row | null; onClose: () => void }) {
  const kandang = useKandangList({});
  const [kandangId, setKandangId] = useState(row ? String(row.kandangId) : "");
  const [tanggal, setTanggal] = useState(row?.tanggal ?? today());
  const [total, setTotal] = useState<string | null>(row ? String(row.totalAyam) : null);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries([...NUMBERS, ...TEXTS].map(([key]) => [key, row?.[key] == null ? "" : String(row[key])])),
  );
  // A new record starts from the balance in the population records.
  const balance = usePopulasiGet<{ totalAyam: number }>(`/ayam-karantina/saldo/${kandangId}/${tanggal}`, !row && !!kandangId && !!tanggal);
  const totalValue = total ?? String(balance.data?.totalAyam ?? "");

  const save = () => {
    const care = {
      ...Object.fromEntries(NUMBERS.map(([key]) => [key, Number(values[key])])),
      ...Object.fromEntries(TEXTS.map(([key]) => [key, values[key] || null])),
    };
    return row
      ? api.put(`/ayam-karantina/${row.id}`, care)
      : api.post("/ayam-karantina", { ...care, kandangId: Number(kandangId), tanggal, totalAyam: Number(totalValue) });
  };

  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));

  return (
    <SaveModal
      queryKey={QUERY_KEY}
      title={row ? t.common.editName(t.chicken.quarantine) : t.common.add(t.chicken.quarantine)}
      successMessage={t.common.saved}
      save={save}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <OptionSelect id="kandang" label={t.nav.kandang} disabled={!!row} options={kandang.data?.data ?? []} value={kandangId} onChange={setKandangId} />
        <FormField label={t.common.date} htmlFor="tanggal">
          <Input id="tanggal" type="date" required disabled={!!row} value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </FormField>
        <FormField label={t.chicken.totalQuarantine} htmlFor="total">
          <NumberInput id="total" min={0} required disabled={!!row} value={totalValue} onValueChange={setTotal} />
        </FormField>
        {NUMBERS.map(([key, label, decimals]) => (
          <FormField key={key} label={label} htmlFor={key}>
            <NumberInput id={key} min={0} decimals={decimals} placeholder="0" value={values[key]} onValueChange={(v) => set(key, v)} />
          </FormField>
        ))}
        {TEXTS.map(([key, label]) => (
          <FormField key={key} label={label} htmlFor={key}>
            <Input id={key} maxLength={key === "catatan" ? 500 : 255} value={values[key]} onChange={(e) => set(key, e.target.value)} />
          </FormField>
        ))}
      </div>
    </SaveModal>
  );
}
