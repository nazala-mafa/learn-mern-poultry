import { useState } from "react";
import { PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api } from "@/lib/api";
import { useCan } from "@/lib/permissions";
import { useMasterList } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form-modal";
import { dateLabel } from "../pemberian-pakan/shared";
import { formatNumber, SaveModal, useModal } from "../master-kandang/kandang/shared";
import { dateColumn, ListCard, numberColumn, QUERY_KEY, textColumn } from "./shared";
import { NumberInput } from "@/components/number-input";
import { t } from "@/lib/i18n";

type Row = {
  id: number;
  tanggal: string;
  kandang: string;
  umurAyam: number;
  jumlah: number;
  pic: string | null;
  customer: string | null;
  hargaJual: number | null;
  penyebabAfkir: string | null;
  items: { flock: string; pipa: string; jumlah: number }[];
};

export function AfkirPage() {
  const canUpdate = useCan()("populasi.update");
  const editing = useModal<Row>();
  return (
    <ListCard<Row>
      url="/ayam-afkir"
      title={t.chicken.culled}
      description={t.chicken.culledDesc}
      columns={[
        dateColumn(),
        numberColumn("umurAyam", t.chicken.ageWeeks, (r) => r.umurAyam),
        numberColumn("jumlah", t.chicken.culled, (r) => r.jumlah),
        textColumn("pic", t.chicken.pic, (r) => r.pic),
        textColumn("customer", t.chicken.customer, (r) => r.customer),
        numberColumn("harga", t.chicken.price, (r) => r.hargaJual),
        textColumn("penyebab", t.chicken.cause, (r) => r.penyebabAfkir),
      ]}
      actions={
        canUpdate
          ? (row) => (
              <Button size="icon-sm" variant="ghost" aria-label={t.common.editName(`${row.kandang} ${dateLabel(row.tanggal)}`)} title={t.common.edit} onClick={() => editing.open(row)}>
                <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} />
              </Button>
            )
          : undefined
      }
    >
      {editing.state?.item && <EditModal row={editing.state.item} onClose={editing.close} />}
    </ListCard>
  );
}

function EditModal({ row, onClose }: { row: Row; onClose: () => void }) {
  const customers = useMasterList<{ id: number; nama: string; aktif: boolean }>("customer-ayam-afkir", {});
  const [customer, setCustomer] = useState(row.customer ?? "");
  const [harga, setHarga] = useState(row.hargaJual === null ? "" : String(row.hargaJual));
  const [penyebab, setPenyebab] = useState(row.penyebabAfkir ?? "");

  return (
    <SaveModal
      queryKey={QUERY_KEY}
      title={t.common.editName(t.chicken.culled)}
      description={`${row.kandang} · ${dateLabel(row.tanggal)} · ${row.items.map((i) => `${i.pipa}: ${formatNumber(i.jumlah)}`).join(", ")}`}
      successMessage={t.common.saved}
      save={() =>
        api.put(`/ayam-afkir/${row.id}`, {
          customer: customer.trim() || null,
          hargaJual: harga === "" ? null : Number(harga),
          penyebabAfkir: penyebab,
        })
      }
      onClose={onClose}
    >
      <FormField label={t.chicken.customer} htmlFor="customer">
        <Input id="customer" list="customers" maxLength={100} value={customer} onChange={(e) => setCustomer(e.target.value)} />
        <datalist id="customers">
          {customers.data?.data.filter((c) => c.aktif).map((c) => <option key={c.id} value={c.nama} />)}
        </datalist>
      </FormField>
      <FormField label={t.chicken.price} htmlFor="harga">
        <NumberInput id="harga" min={0} decimals={2} value={harga} onValueChange={setHarga} />
      </FormField>
      <FormField label={t.chicken.cause} htmlFor="penyebab">
        <Input id="penyebab" required maxLength={500} value={penyebab} onChange={(e) => setPenyebab(e.target.value)} />
      </FormField>
    </SaveModal>
  );
}
