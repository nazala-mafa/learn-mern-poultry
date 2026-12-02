import { useState } from "react";
import { api, type Kandang } from "@/lib/api";
import { useStrains, useUsers } from "@/lib/queries";
import { FormField } from "@/components/form-modal";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SaveModal } from "./shared";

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
      <Input
        id={id}
        required
        {...(max ? { type: "number", min: 1, max, step: 1 } : { maxLength: 100, pattern: ".*\\S.*" })}
        placeholder={`Masukkan ${label.toLowerCase()}…`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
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
      title={kandang ? "Edit Kandang" : "Tambah Kandang"}
      save={save}
      successMessage={kandang ? "Kandang diperbarui" : "Kandang ditambahkan"}
    >
      <FormField label="Pilih Strain" htmlFor="strain">
        <Select value={strainId} onValueChange={setStrainId} required>
          <SelectTrigger id="strain" className="w-full">
            <SelectValue placeholder="Pilih strain" />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectGroup>
              {strains.data?.data.map((s) => (
                <SelectItem key={s.id} value={String(s.id)}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </FormField>
      <FormField label="User (Anak Kandang)">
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
          {users.data?.data.length === 0 && <span className="text-muted-foreground">Belum ada user.</span>}
        </div>
      </FormField>
      <TextField id="nama" label="Nama Kandang" value={nama} onChange={setNama} />

      {!kandang && (
        <fieldset className="grid gap-4 border-t pt-4">
          <legend className="sr-only">Generate Flock dan Pipa (Opsional)</legend>
          <Toggle label="Generate Flock" checked={generateFlock} onChange={setGenerateFlock} />
          {generateFlock && (
            <>
              <TextField id="nama-flock" label="Nama Flock" value={namaFlock} onChange={setNamaFlock} />
              <TextField id="banyak-flock" label="Banyak Flock" value={banyakFlock} onChange={setBanyakFlock} number={50} />
              <Toggle label="Generate Pipa" checked={generatePipa} onChange={setGeneratePipa} />
              {generatePipa && (
                <>
                  <TextField id="nama-pipa" label="Nama Pipa" value={namaPipa} onChange={setNamaPipa} />
                  <TextField id="banyak-pipa" label="Banyak Pipa per Flock" value={banyakPipa} onChange={setBanyakPipa} number={50} />
                  <TextField id="kapasitas" label="Kapasitas Pipa" value={kapasitas} onChange={setKapasitas} number={100000} />
                </>
              )}
            </>
          )}
        </fieldset>
      )}
    </SaveModal>
  );
}
