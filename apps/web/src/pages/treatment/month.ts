import { t } from "@/lib/i18n";

/** Helpers for `YYYY-MM` months. Everything is computed in UTC so no timezone can shift a day. */
const toDate = (bulan: string) => new Date(`${bulan}-01T00:00:00Z`);

export const monthLabel = (bulan: string) =>
  toDate(bulan).toLocaleDateString(t.locale, { month: "long", year: "numeric", timeZone: "UTC" });

export const dayLabel = (tanggal: string) =>
  new Date(`${tanggal}T00:00:00Z`).toLocaleDateString(t.locale, { dateStyle: "full", timeZone: "UTC" });

export const addMonths = (bulan: string, amount: number) => {
  const date = toDate(bulan);
  date.setUTCMonth(date.getUTCMonth() + amount);
  return date.toISOString().slice(0, 7);
};

/** Every date of the month, plus how many blank cells precede it in a Monday-first week. */
export const monthDays = (bulan: string) => {
  const first = toDate(bulan);
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return {
    offset: (first.getUTCDay() + 6) % 7,
    dates: Array.from({ length: count }, (_, i) => `${bulan}-${String(i + 1).padStart(2, "0")}`),
  };
};

/** Today in the browser's timezone, as `YYYY-MM-DD`. */
export const today = () => new Date().toLocaleDateString("sv-SE");
