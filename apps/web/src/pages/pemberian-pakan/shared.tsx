import type { ReactNode } from "react";
import axios from "axios";
import { useUsers } from "@/lib/queries";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField, NoOptions } from "@/components/form-modal";
import { t } from "@/lib/i18n";

export const LIST_HREF = "#/pemberian-pakan";

export const formatKg = (value: number | null) =>
  value === null ? "–" : value.toLocaleString(t.locale, { maximumFractionDigits: 2 });

export const dateLabel = (tanggal: string) =>
  new Date(`${tanggal}T00:00:00`).toLocaleDateString(t.locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

export const errorMessage = (err: unknown, fallback: string) =>
  (axios.isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined) ?? fallback;

// Radix Select items cannot have an empty value.
const NONE = "__none__";

export function OptionSelect({ id, label, options, value, onChange, optional, disabled }: {
  id: string;
  label: string;
  options: { id: number; nama: string }[];
  value: string;
  onChange: (v: string) => void;
  optional?: boolean;
  disabled?: boolean;
}) {
  return (
    <FormField label={label} htmlFor={id}>
      <Select
        value={optional ? value || NONE : value}
        onValueChange={(v) => onChange(v === NONE ? "" : v)}
        required={!optional}
        disabled={disabled}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={t.common.select(label)} />
        </SelectTrigger>
        <SelectContent position="popper">
          <SelectGroup>
            {optional && <SelectItem value={NONE}>–</SelectItem>}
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

/** Until there is a login, the pelaksana (and the egg pencatat) are picked by hand. */
export function UserSelect(props: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  const users = useUsers({});
  return <OptionSelect {...props} optional options={users.data?.data.map((u) => ({ id: u.id, nama: u.name ?? u.email })) ?? []} />;
}

export function Message({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground p-4 text-sm">{children}</p>;
}
