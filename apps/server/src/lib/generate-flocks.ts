/** 0 -> A, 25 -> Z, 26 -> AA. */
const letters = (index: number): string =>
  (index >= 26 ? letters(Math.floor(index / 26) - 1) : "") + String.fromCharCode(65 + (index % 26));

type Options = {
  nama: string;
  banyak: number;
  generatePipa?: { nama: string; banyakPerFlock: number; kapasitas: number };
};

/** "Flock 01" holds "Pipa A1", "Pipa A2", …; "Flock 02" holds "Pipa B1", … */
export const generateFlocks = ({ nama, banyak, generatePipa: pipa }: Options) =>
  Array.from({ length: banyak }, (_, f) => ({
    nama: `${nama} ${String(f + 1).padStart(2, "0")}`,
    pipas: Array.from({ length: pipa?.banyakPerFlock ?? 0 }, (_, p) => ({
      nama: `${pipa!.nama} ${letters(f)}${p + 1}`,
      kapasitas: pipa!.kapasitas,
    })),
  }));
