import { z } from "zod";
import { listQuerySchema } from "./list.js";

const id = z.coerce.number().int().positive().meta({ example: 1 });
const bodyId = z.int().positive().meta({ example: 1 });
const date = z.iso.date().meta({ example: "2026-10-22" });
const count = z.int().min(0).max(10_000_000);
const decimal = z.number().min(0).max(999_999).multipleOf(0.01);
const text = (max: number) => z.string().trim().max(max).nullable().default(null);
const uri = z.string().max(500).regex(/^\/api\/uploads\/[\w-]+\.\w+$/, "File tidak valid");

export const idParamSchema = z.object({ id });
export const dayParamSchema = z.object({ kandangId: id, tanggal: date });

export const populasiFilterSchema = listQuerySchema.extend({
  kandangId: id.optional(),
  dateStart: date.optional(),
  dateEnd: date.optional(),
});

export const pengadaanCreateSchema = z
  .object({
    tanggal: date,
    kandangId: bodyId,
    umurAyam: z.int().min(0).max(1000),
    penyesuaianHari: z.int().min(-365).max(365).default(0),
    jumlahDatang: count.min(1),
    jumlahMati: count.default(0),
    jumlahSakit: count.default(0),
    kondisiAyam: z.string().trim().min(1).max(255),
    catatan: text(2000),
  })
  .refine((v) => v.jumlahMati + v.jumlahSakit <= v.jumlahDatang, "Ayam sakit + mati tidak boleh melebihi ayam datang")
  .meta({ id: "PengadaanAyamCreate" });

export const pengadaanUpdateSchema = z
  .object({
    kondisiAyam: z.string().trim().min(1).max(255),
    catatan: text(2000),
    distribusi: z
      .array(z.object({ pipaId: bodyId, jumlahAyam: count.min(1) }))
      .refine((items) => new Set(items.map((i) => i.pipaId)).size === items.length, "Pipa tidak boleh ganda"),
    berkas: z.array(z.object({ jenis: z.enum(["SUPPLIER", "DOKUMENTASI"]), nama: z.string().trim().min(1).max(255), uri })).max(50),
  })
  .meta({ id: "PengadaanAyamUpdate" });

export const populasiInputSchema = z
  .object({
    items: z
      .array(
        z.object({
          pipaId: bodyId,
          ayamMati: count,
          ayamAfkir: count,
          masukKarantina: count,
          keluarKarantina: count,
          pindah: z.object({ tujuanPipaId: bodyId, jumlah: count.min(1) }).nullable().default(null),
        }),
      )
      .min(1)
      .refine((items) => new Set(items.map((i) => i.pipaId)).size === items.length, "Pipa tidak boleh ganda"),
  })
  .meta({ id: "PopulasiAyamInput" });

export const afkirInputSchema = z
  .object({
    /** An existing customer by name, or a new one. */
    customer: text(100),
    hargaJual: z.number().min(0).max(1_000_000_000).multipleOf(0.01).nullable().default(null),
    penyebabAfkir: z.string().trim().min(1).max(500),
  })
  .meta({ id: "AyamAfkirInput" });

const care = {
  ayamMati: count,
  ayamAfkir: count,
  pemberianPakan: decimal,
  sisaPakan: decimal,
  telurBagus: count,
  telurRetak: count,
  telurRusak: count,
  beratBagus: count,
  beratRetak: count,
  beratRusak: count,
  pengobatan: text(255),
  jumlahDiobati: count,
  penyemprotan: text(255),
  vaksin: text(255),
  catatan: text(500),
};

export const karantinaUpdateSchema = z.object(care).meta({ id: "AyamKarantinaUpdate" });
export const karantinaCreateSchema = z
  .object({ kandangId: bodyId, tanggal: date, totalAyam: count, ...care })
  .meta({ id: "AyamKarantinaInput" });
