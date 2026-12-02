import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { api, type Master } from "@/lib/api";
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

function NameForm({ resource, title, item, onClose }: { resource: string; title: string; item: Master | null; onClose: () => void }) {
  const [nama, setNama] = useState(item?.nama ?? "");
  return (
    <SaveModal
      queryKey={resource}
      onClose={onClose}
      title={`${item ? "Edit" : "Tambah"} ${title}`}
      successMessage="Data disimpan"
      save={() => (item ? api.patch(`/master-kandang/${resource}/${item.id}`, { nama }) : api.post(`/master-kandang/${resource}`, { nama }))}
    >
      <FormField label="Nama" htmlFor="nama">
        <Input id="nama" required maxLength={100} value={nama} onChange={(e) => setNama(e.target.value)} />
      </FormField>
    </SaveModal>
  );
}

const namePage = (resource: string, title: string, description: string) =>
  function NamePage() {
    return (
      <MasterPage<Master>
        // Remounts when switching between these pages, so no modal or search text carries over.
        key={resource}
        resource={resource}
        title={title}
        description={description}
        columns={columns}
        tableOptions={tableOptions}
        form={(item, onClose) => <NameForm resource={resource} title={title} item={item} onClose={onClose} />}
      />
    );
  };

export const JenisPakanPage = namePage("jenis-pakan", "Jenis Pakan", "Kelola jenis pakan yang digunakan di peternakan.");
export const JenisTreatmentPage = namePage("jenis-treatment", "Jenis Treatment", "Kelola jenis treatment, misalnya vaksin atau vitamin.");
export const MetodeTreatmentPage = namePage("metode-treatment", "Metode Treatment", "Kelola cara pemberian treatment.");
