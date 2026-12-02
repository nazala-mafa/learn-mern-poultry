import { z } from "zod";
import { listQuerySchema } from "./list.js";

const id = z.coerce.number().int().positive().meta({ example: 1 });
const text = z.string().trim().min(1).max(255);
/** Optional text: an empty string or null clears it. */
const optionalText = z.string().trim().max(255).nullable().default(null).transform((v) => v || null);
const bulan = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Format bulan: YYYY-MM").meta({ example: "2026-10" });

export const treatmentIdParamSchema = z.object({ id });
export const treatmentMonthParamSchema = z.object({ kandangId: id, bulan });

export const treatmentInputSchema = z
  .object({
    kandangId: z.int().positive().meta({ example: 1 }),
    tanggal: z.iso.date().meta({ example: "2026-10-30" }),
    waktu: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format waktu: HH:mm").meta({ example: "08:00" }),
    jenisId: z.int().positive().meta({ example: 1 }),
    metodeId: z.int().positive().meta({ example: 1 }),
    merkOvk: text.meta({ example: "Xtra-Vitan" }),
    area: optionalText.meta({ example: "Semua Flock" }),
    dosis: optionalText.meta({ example: "1 gram per 12 liter air" }),
    flockIds: z.array(z.int().positive()).default([]).meta({ description: "Empty means every flock" }),
  })
  .meta({ id: "TreatmentInput" });

export const treatmentStatusSchema = z.object({ selesai: z.boolean() }).meta({ id: "TreatmentStatusInput" });

export const treatmentSchema = treatmentInputSchema
  .extend({
    id: z.int(),
    jenis: z.string(),
    metode: z.string(),
    area: z.string().nullable(),
    dosis: z.string().nullable(),
    executedAt: z.string().nullable().meta({ example: "08:00", description: "Time of day it was done" }),
  })
  .meta({ id: "Treatment" });

export const treatmentMonthSchema = z
  .object({
    kandang: z.object({ id: z.int(), nama: z.string() }),
    bulan,
    flocks: z.array(z.object({ id: z.int(), nama: z.string() })),
    items: z.array(treatmentSchema),
  })
  .meta({ id: "TreatmentMonth" });

export const treatmentListQuerySchema = listQuerySchema.extend({
  sort: z.enum(["bulan", "kandang", "total"]).optional().meta({ description: "Default: newest month first" }),
  kandangId: id.optional(),
});

export const treatmentBulanSchema = z
  .object({ kandangId: z.int(), kandang: z.string(), bulan, total: z.int(), selesai: z.int() })
  .meta({ id: "TreatmentBulan" });

export const treatmentListSummarySchema = z.object({ total: z.int() }).meta({ id: "TreatmentListSummary" });
