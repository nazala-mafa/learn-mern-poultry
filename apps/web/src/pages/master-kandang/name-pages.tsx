import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { api, type JenisTreatment, type Master } from "@/lib/api";
import { FormField } from "@/components/form-modal";
import { Input } from "@/components/ui/input";
import { SaveModal } from "./kandang/shared";
import { MasterPage } from "./master-page";
import { t } from "@/lib/i18n";

const tableOptions = { sortable: ["nama", "createdAt"], filters: [] };

const columns: ColumnDef<Master>[] = [
  { accessorKey: "nama", header: t.common.name, meta: { label: t.common.name }, size: 280 },
  {
    accessorKey: "createdAt",
    header: t.master.created,
    meta: { label: t.master.created },
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(t.locale),
  },
];

const warnaColumn: ColumnDef<JenisTreatment> = {
  accessorKey: "warna",
  header: t.master.color,
  meta: { label: t.master.color },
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
      title={item ? t.common.editName(title) : t.common.add(title)}
      successMessage={t.common.saved}
      save={() => (item ? api.patch(`/master-kandang/${resource}/${item.id}`, body) : api.post(`/master-kandang/${resource}`, body))}
    >
      <FormField label={t.common.name} htmlFor="nama">
        <Input id="nama" required maxLength={100} value={nama} onChange={(e) => setNama(e.target.value)} />
      </FormField>
      {withWarna && (
        <FormField label={t.master.color} htmlFor="warna">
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

export const JenisPakanPage = namePage("jenis-pakan", t.nav.feedType, t.master.feedTypeDescription);
export const JenisTreatmentPage = namePage("jenis-treatment", t.nav.treatmentType, t.master.treatmentTypeDescription, true);
export const MetodeTreatmentPage = namePage("metode-treatment", t.nav.treatmentMethod, t.master.treatmentMethodDescription);
