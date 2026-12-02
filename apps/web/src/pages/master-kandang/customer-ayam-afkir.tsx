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
  { accessorKey: "nama", header: "Nama", meta: { label: "Nama" }, size: 220 },
  textColumn("telepon", "Telepon"),
  textColumn("alamat", "Alamat"),
  textColumn("catatan", "Catatan"),
  {
    accessorKey: "aktif",
    header: "Status",
    enableSorting: false,
    meta: {
      label: "Status",
      filterOptions: [
        { value: "true", label: "Aktif" },
        { value: "false", label: "Nonaktif" },
      ],
    },
    cell: ({ row }) => (
      <span className="bg-secondary text-secondary-foreground rounded-md px-2 py-0.5 text-xs font-medium">
        {row.original.aktif ? "Aktif" : "Nonaktif"}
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
      title={`${item ? "Edit" : "Tambah"} Customer Ayam Afkir`}
      successMessage="Data disimpan"
      save={() => (item ? api.patch(`/master-kandang/${RESOURCE}/${item.id}`, values) : api.post(`/master-kandang/${RESOURCE}`, values))}
    >
      {field("nama", "Nama", 100)}
      {field("telepon", "Telepon / WhatsApp", 20)}
      {field("alamat", "Alamat", 500)}
      {field("catatan", "Catatan", 500)}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={values.aktif} onChange={(e) => setValues({ ...values, aktif: e.target.checked })} />
        Customer aktif
      </label>
    </SaveModal>
  );
}

export function CustomerAyamAfkirPage() {
  return (
    <MasterPage<CustomerAyamAfkir>
      key={RESOURCE}
      resource={RESOURCE}
      title="Customer Ayam Afkir"
      description="Kelola pembeli ayam afkir beserta kontaknya."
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
