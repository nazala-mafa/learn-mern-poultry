import { useCan } from "@/lib/permissions";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type Master, type Treatment } from "@/lib/api";
import { useMasterList } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField, NoOptions } from "@/components/form-modal";
import { SaveModal } from "../master-kandang/kandang/shared";
import { dayLabel } from "./month";
import { t } from "@/lib/i18n";

function MasterSelect({ id, label, options, value, onChange }: {
  id: string;
  label: string;
  options: Master[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <FormField label={label} htmlFor={id}>
      <Select value={value} onValueChange={onChange} required>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={t.common.select(label)} />
        </SelectTrigger>
        <SelectContent position="popper">
          <SelectGroup>
            {options.map((o) => (
              <SelectItem key={o.id} value={String(o.id)}>
                {o.nama}
              </SelectItem>
            ))}
            {options.length === 0 && <NoOptions />}
          </SelectGroup>
        </SelectContent>
      </Select>
    </FormField>
  );
}

/** Add or edit (and delete) one task of a day. */
export function TreatmentForm({ kandangId, flocks, tanggal, item, onClose }: {
  kandangId: number;
  flocks: { id: number; nama: string }[];
  tanggal: string;
  item?: Treatment;
  onClose: () => void;
}) {
  const jenis = useMasterList<Master>("jenis-treatment", {});
  const metode = useMasterList<Master>("metode-treatment", {});
  const queryClient = useQueryClient();
  const can = useCan();

  const [form, setForm] = useState({
    tanggal,
    waktu: item?.waktu ?? "",
    jenisId: item ? String(item.jenisId) : "",
    metodeId: item ? String(item.metodeId) : "",
    merkOvk: item?.merkOvk ?? "",
    area: item?.area ?? "",
    dosis: item?.dosis ?? "",
  });
  const [flockIds, setFlockIds] = useState(item?.flockIds ?? []);
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const [confirming, setConfirming] = useState(false);
  const remove = useMutation({
    mutationFn: () => api.delete(`/treatments/${item?.id}`),
    onSuccess: () => {
      toast.success(t.treatment.deleted);
      onClose();
      return queryClient.invalidateQueries({ queryKey: ["treatment"] });
    },
    onError: () => toast.error(t.treatment.deleteFailed),
  });

  const save = () => {
    const body = { ...form, kandangId, jenisId: Number(form.jenisId), metodeId: Number(form.metodeId), flockIds };
    return item ? api.patch(`/treatments/${item.id}`, body) : api.post("/treatments", body);
  };

  const textField = (key: "merkOvk" | "area" | "dosis", label: string) => (
    <FormField label={label} htmlFor={key}>
      <Input id={key} required={key === "merkOvk"} maxLength={255} pattern={key === "merkOvk" ? ".*\\S.*" : undefined} value={form[key]} onChange={(e) => set(key)(e.target.value)} />
    </FormField>
  );

  return (
    <SaveModal
      queryKey="treatment"
      onClose={onClose}
      title={item ? t.common.editName(t.nav.treatment) : t.common.add(t.nav.treatment)}
      description={dayLabel(tanggal)}
      save={save}
      successMessage={item ? t.treatment.updated : t.treatment.added}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t.common.date} htmlFor="tanggal">
          <Input id="tanggal" type="date" required value={form.tanggal} onChange={(e) => set("tanggal")(e.target.value)} />
        </FormField>
        <FormField label={t.treatment.time} htmlFor="waktu">
          <Input id="waktu" type="time" required value={form.waktu} onChange={(e) => set("waktu")(e.target.value)} />
        </FormField>
        <MasterSelect id="jenis" label={t.nav.treatmentType} options={jenis.data?.data ?? []} value={form.jenisId} onChange={set("jenisId")} />
        <MasterSelect id="metode" label={t.nav.treatmentMethod} options={metode.data?.data ?? []} value={form.metodeId} onChange={set("metodeId")} />
        {textField("merkOvk", t.treatment.brand)}
        {textField("area", t.treatment.area)}
      </div>
      {textField("dosis", t.treatment.dose)}
      <FormField label={t.treatment.flockHint}>
        <div className="flex max-h-32 flex-wrap gap-x-4 gap-y-1 overflow-y-auto rounded-xl border p-3">
          {flocks.map((flock) => (
            <label key={flock.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={flockIds.includes(flock.id)}
                onChange={(e) =>
                  setFlockIds((ids) => (e.target.checked ? [...ids, flock.id] : ids.filter((id) => id !== flock.id)))
                }
              />
              {flock.nama}
            </label>
          ))}
          {flocks.length === 0 && <span className="text-muted-foreground text-sm">{t.treatment.noFlock}</span>}
        </div>
      </FormField>
      {item && can("treatment.delete") && (
        <Button
          type="button"
          variant="destructive"
          className="justify-self-start"
          disabled={remove.isPending}
          onClick={() => (confirming ? remove.mutate() : setConfirming(true))}
        >
          {confirming ? t.treatment.confirmDelete : t.treatment.delete}
        </Button>
      )}
    </SaveModal>
  );
}
