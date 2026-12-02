import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { WhatsappIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { api, type CustomerAyamAfkir } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/form-modal";
import { Input } from "@/components/ui/input";
import { SaveModal } from "./kandang/shared";
import { MasterPage } from "./master-page";
import { t } from "@/lib/i18n";

const RESOURCE = "customer-ayam-afkir";
const tableOptions = { sortable: ["nama", "createdAt"], filters: ["aktif"] };

/** wa.me wants the international form without `+`; a leading 0 is read as Indonesia (62). */
const whatsappUrl = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "").replace(/^0/, "62")}`;

const textColumn = (key: "telepon" | "alamat" | "catatan", label: string): ColumnDef<CustomerAyamAfkir> => ({
  id: key,
  accessorFn: (c) => c[key] ?? "",
  header: label,
  meta: { label },
  enableSorting: false,
  cell: ({ row }) => <span className="block max-w-64 truncate" title={row.original[key] ?? undefined}>{row.original[key] ?? "—"}</span>,
});

const columns: ColumnDef<CustomerAyamAfkir>[] = [
  { accessorKey: "nama", header: t.common.name, meta: { label: t.common.name }, size: 220 },
  textColumn("telepon", t.customer.phone),
  textColumn("alamat", t.customer.address),
  textColumn("catatan", t.customer.note),
  {
    accessorKey: "aktif",
    header: t.customer.status,
    enableSorting: false,
    meta: {
      label: t.customer.status,
      filterOptions: [
        { value: "true", label: t.customer.active },
        { value: "false", label: t.customer.inactive },
      ],
    },
    cell: ({ row }) => (
      <span className="bg-secondary text-secondary-foreground rounded-md px-2 py-0.5 text-xs font-medium">
        {row.original.aktif ? t.customer.active : t.customer.inactive}
      </span>
    ),
  },
];

function CustomerForm({ item, onClose }: { item: CustomerAyamAfkir | null; onClose: () => void }) {
  const [values, setValues] = useState({
    nama: item?.nama ?? "",
    telepon: item?.telepon ?? "",
    alamat: item?.alamat ?? "",
    catatan: item?.catatan ?? "",
    aktif: item?.aktif ?? true,
  });
  const field = (key: "nama" | "telepon" | "alamat" | "catatan", label: string, maxLength: number) => (
    <FormField label={label} htmlFor={key}>
      <Input
        id={key}
        type={key === "telepon" ? "tel" : "text"}
        required={key === "nama"}
        maxLength={maxLength}
        value={values[key]}
        onChange={(e) => setValues({ ...values, [key]: e.target.value })}
      />
    </FormField>
  );

  return (
    <SaveModal
      queryKey={RESOURCE}
      onClose={onClose}
      title={item ? t.common.editName(t.nav.customer) : t.common.add(t.nav.customer)}
      successMessage={t.common.saved}
      save={() => (item ? api.patch(`/master-kandang/${RESOURCE}/${item.id}`, values) : api.post(`/master-kandang/${RESOURCE}`, values))}
    >
      {field("nama", t.common.name, 100)}
      {field("telepon", t.customer.phoneWhatsapp, 20)}
      {field("alamat", t.customer.address, 500)}
      {field("catatan", t.customer.note, 500)}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={values.aktif} onChange={(e) => setValues({ ...values, aktif: e.target.checked })} />
        {t.customer.isActive}
      </label>
    </SaveModal>
  );
}

export function CustomerAyamAfkirPage() {
  return (
    <MasterPage<CustomerAyamAfkir>
      key={RESOURCE}
      resource={RESOURCE}
      title={t.nav.customer}
      description={t.customer.description}
      columns={columns}
      tableOptions={tableOptions}
      rowActions={(c) =>
        c.telepon && (
          <Button size="icon-sm" variant="ghost" asChild>
            <a href={whatsappUrl(c.telepon)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${c.nama}`} title="WhatsApp">
              <HugeiconsIcon icon={WhatsappIcon} strokeWidth={2} />
            </a>
          </Button>
        )
      }
      form={(item, onClose) => <CustomerForm item={item} onClose={onClose} />}
    />
  );
}
