import { useState } from "react";
import { api, type Kandang } from "@/lib/api";
import { useStrains, useUsers } from "@/lib/queries";
import { FormField, NoOptions } from "@/components/form-modal";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SaveModal } from "./shared";
import { NumberInput } from "@/components/number-input";
import { t } from "@/lib/i18n";

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

function TextField(props: { id: string; label: string; value: string; onChange: (v: string) => void; number?: number }) {
  const { id, label, value, onChange, number: max } = props;
  return (
    <FormField label={label} htmlFor={id}>
      {max ? (
        <NumberInput id={id} required min={1} max={max} placeholder={t.common.enter(label)} value={value} onValueChange={onChange} />
      ) : (
        <Input id={id} required maxLength={100} pattern=".*\\S.*" placeholder={t.common.enter(label)} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </FormField>
  );
}

/** Add (with optional flock and pipa generation) or edit a kandang. */
export function KandangForm({ kandang, onClose }: { kandang: Kandang | null; onClose: () => void }) {
  const strains = useStrains();
  const users = useUsers({});

  const [strainId, setStrainId] = useState(kandang ? String(kandang.strain.id) : "");
  const [userIds, setUserIds] = useState(kandang?.users.map((u) => u.id) ?? []);
  const [nama, setNama] = useState(kandang?.nama ?? "");
  const [generateFlock, setGenerateFlock] = useState(false);
  const [namaFlock, setNamaFlock] = useState("");
  const [banyakFlock, setBanyakFlock] = useState("");
  const [generatePipa, setGeneratePipa] = useState(false);
  const [namaPipa, setNamaPipa] = useState("");
  const [banyakPipa, setBanyakPipa] = useState("");
  const [kapasitas, setKapasitas] = useState("");

  const save = () => {
    const body = { strainId: Number(strainId), userIds, nama };
    if (kandang) return api.patch(`/master-kandang/kandang/${kandang.id}`, body);
    return api.post("/master-kandang/kandang", {
      ...body,
      generateFlock: generateFlock
        ? {
            nama: namaFlock,
            banyak: Number(banyakFlock),
            generatePipa: generatePipa
              ? { nama: namaPipa, banyakPerFlock: Number(banyakPipa), kapasitas: Number(kapasitas) }
              : undefined,
          }
        : undefined,
    });
  };

  return (
    <SaveModal
      onClose={onClose}
      title={kandang ? t.common.editName(t.nav.kandang) : t.common.add(t.nav.kandang)}
      save={save}
      successMessage={kandang ? t.kandang.updated : t.kandang.added}
    >
      <FormField label={t.kandang.selectStrain} htmlFor="strain">
        <Select value={strainId} onValueChange={setStrainId} required>
          <SelectTrigger id="strain" className="w-full">
            <SelectValue placeholder={t.common.select(t.kandang.strain)} />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectGroup>
              {strains.data?.data.map((s) => (
                <SelectItem key={s.id} value={String(s.id)}>
                  {s.name}
                </SelectItem>
              ))}
              {strains.data?.data.length === 0 && <NoOptions />}
            </SelectGroup>
          </SelectContent>
        </Select>
      </FormField>
      <FormField label={t.kandang.keeper}>
        <div className="grid max-h-32 gap-1 overflow-y-auto rounded-xl border p-3">
          {users.data?.data.map((u) => (
            <label key={u.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={userIds.includes(u.id)}
                onChange={(e) =>
                  setUserIds((ids) => (e.target.checked ? [...ids, u.id] : ids.filter((id) => id !== u.id)))
                }
              />
              {u.name ?? u.email}
            </label>
          ))}
          {users.data?.data.length === 0 && <span className="text-muted-foreground">{t.kandang.noUser}</span>}
        </div>
      </FormField>
      <TextField id="nama" label={t.kandang.name} value={nama} onChange={setNama} />

      {!kandang && (
        <fieldset className="grid gap-4 border-t pt-4">
          <legend className="sr-only">{t.kandang.generateLegend}</legend>
          <Toggle label={t.kandang.generateFlock} checked={generateFlock} onChange={setGenerateFlock} />
          {generateFlock && (
            <>
              <TextField id="nama-flock" label={t.flock.name} value={namaFlock} onChange={setNamaFlock} />
              <TextField id="banyak-flock" label={t.kandang.flockCount} value={banyakFlock} onChange={setBanyakFlock} number={50} />
              <Toggle label={t.kandang.generatePipe} checked={generatePipa} onChange={setGeneratePipa} />
              {generatePipa && (
                <>
                  <TextField id="nama-pipa" label={t.pipe.name} value={namaPipa} onChange={setNamaPipa} />
                  <TextField id="banyak-pipa" label={t.kandang.pipePerFlock} value={banyakPipa} onChange={setBanyakPipa} number={50} />
                  <TextField id="kapasitas" label={t.kandang.pipeCapacity} value={kapasitas} onChange={setKapasitas} number={100000} />
                </>
              )}
            </>
          )}
        </fieldset>
      )}
    </SaveModal>
  );
}
