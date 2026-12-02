import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { api, type JenisTreatment, type Master } from "@/lib/api";
import { FormField } from "@/components/form-modal";
import { Input } from "@/components/ui/input";
import { SaveModal } from "./kandang/shared";
import { MasterPage } from "./master-page";

const tableOptions = { sortable: ["nama", "createdAt"], filters: [] };

const columns: ColumnDef<Master>[] = [
  { accessorKey: "nama", header: "Nama", meta: { label: "Nama" }, size: 280 },
  {
    accessorKey: "createdAt",
    header: "Dibuat",
    meta: { label: "Dibuat" },
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString("id-ID"),
  },
];

const warnaColumn: ColumnDef<JenisTreatment> = {
  accessorKey: "warna",
  header: "Warna",
  meta: { label: "Warna" },
  cell: ({ row }) => (
    <span className="flex items-center gap-2">
      <span className="size-4 rounded border" style={{ backgroundColor: row.original.warna }} />
      {row.original.warna}
    </span>
  ),
};

const jenisTreatmentColumns = [columns[0], warnaColumn, ...columns.slice(1)] as ColumnDef<Master>[];

type NameFormProps = {
  resource: string;
  title: string;
  item: (Master & { warna?: string }) | null;
  onClose: () => void;
  withWarna: boolean;
};

function NameForm({ resource, title, item, onClose, withWarna }: NameFormProps) {
  const [nama, setNama] = useState(item?.nama ?? "");
  const [warna, setWarna] = useState(item?.warna ?? "#94a3b8");
  const body = withWarna ? { nama, warna } : { nama };
  return (
    <SaveModal
      queryKey={resource}
      onClose={onClose}
      title={`${item ? "Edit" : "Tambah"} ${title}`}
      successMessage="Data disimpan"
      save={() => (item ? api.patch(`/master-kandang/${resource}/${item.id}`, body) : api.post(`/master-kandang/${resource}`, body))}
    >
      <FormField label="Nama" htmlFor="nama">
        <Input id="nama" required maxLength={100} value={nama} onChange={(e) => setNama(e.target.value)} />
      </FormField>
      {withWarna && (
        <FormField label="Warna" htmlFor="warna">
          <Input id="warna" type="color" className="w-20 cursor-pointer p-1" value={warna} onChange={(e) => setWarna(e.target.value)} />
        </FormField>
      )}
    </SaveModal>
  );
}

const namePage = (resource: string, title: string, description: string, withWarna = false) =>
  function NamePage() {
    return (
      <MasterPage<Master>
        // Remounts when switching between these pages, so no modal or search text carries over.
        key={resource}
        resource={resource}
        title={title}
        description={description}
        columns={withWarna ? jenisTreatmentColumns : columns}
        tableOptions={tableOptions}
        form={(item, onClose) => <NameForm resource={resource} title={title} item={item} onClose={onClose} withWarna={withWarna} />}
      />
    );
  };

export const JenisPakanPage = namePage("jenis-pakan", "Jenis Pakan", "Kelola jenis pakan yang digunakan di peternakan.");
export const JenisTreatmentPage = namePage("jenis-treatment", "Jenis Treatment", "Kelola jenis treatment, misalnya vaksin atau vitamin.", true);
export const MetodeTreatmentPage = namePage("metode-treatment", "Metode Treatment", "Kelola cara pemberian treatment.");
