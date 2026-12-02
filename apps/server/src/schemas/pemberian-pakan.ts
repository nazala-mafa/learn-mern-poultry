import { z } from "zod";
import { listQuerySchema } from "./list.js";

const id = z.coerce.number().int().positive().meta({ example: 1 });
const bodyId = z.int().positive().meta({ example: 1 });
const optionalUserId = bodyId.nullable().default(null);
const date = z.iso.date().meta({ example: "2026-10-22" });
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format waktu: HH:mm").meta({ example: "07:00" });
const persen = z.number().min(0).max(100).multipleOf(0.01);

export const pakanIdParamSchema = z.object({ id });
export const pakanDraftQuerySchema = z.object({ kandangId: id, tanggal: date });

export const pakanListQuerySchema = listQuerySchema.extend({
  sort: z.enum(["tanggal", "kandang", "jenisPakan"]).optional().meta({ description: "Default: newest date first" }),
  kandangId: id.optional(),
  jenisPakanId: id.optional(),
  dateStart: date.optional(),
  dateEnd: date.optional(),
});

export const perhitunganInputSchema = z
  .object({
    tanggal: date,
    kandangId: bodyId,
    jenisPakanId: bodyId,
    umurAyam: z.int().min(0).max(1000).meta({ example: 33, description: "Weeks" }),
    userCreatorId: optionalUserId,
    proporsiPagi: persen.meta({ example: 35 }),
    proporsiSore: persen.meta({ example: 65 }),
    waktuPagi: time,
    waktuSore: time,
    catatan: z.string().trim().max(500).nullable().default(null).transform((v) => v || null),
    items: z
      .array(
        z.object({
          pipaId: bodyId,
          jumlahAyam: z.int().min(0).max(1_000_000),
          perEkor: z.int().min(0).max(10_000).meta({ description: "Grams per bird" }),
        }),
      )
      .min(1)
      .refine((items) => new Set(items.map((i) => i.pipaId)).size === items.length, "Pipa tidak boleh ganda"),
  })
  .refine((v) => Math.abs(v.proporsiPagi + v.proporsiSore - 100) < 0.001, {
    path: ["proporsiSore"],
    message: "Proporsi pagi + sore harus 100%",
  })
  .meta({ id: "PerhitunganPakanInput" });

export const duplicatePakanSchema = z.object({ tanggal: date, kandangId: bodyId }).meta({ id: "DuplicatePakanInput" });

export const sisaPakanInputSchema = z
  .object({
    userExecutorId: optionalUserId,
    items: z.array(z.object({ flockId: bodyId, sisaKg: z.number().min(0).max(1_000_000) })).min(1),
  })
  .meta({ id: "SisaPakanInput" });

export const pakanRowSchema = z
  .object({
    id: z.int(),
    tanggal: date,
    kandangId: z.int(),
    kandang: z.string(),
    jenisPakan: z.string(),
    pencatat: z.string().nullable(),
    pelaksana: z.string().nullable(),
    umurAyam: z.int(),
    jumlahAyam: z.int(),
    pemberianKg: z.number(),
    sisaKg: z.number().nullable().meta({ description: "Null until the leftover is recorded" }),
    konsumsiKg: z.number().nullable(),
    perEkorRealisasi: z.number().nullable(),
    perEkorStandar: z.number().nullable(),
    perKandangStandarKg: z.number().nullable(),
  })
  .meta({ id: "PemberianPakanRow" });

export const pakanDetailSchema = pakanRowSchema
  .extend({
    jenisPakanId: z.int(),
    userCreatorId: z.int().nullable(),
    userExecutorId: z.int().nullable(),
    proporsiPagi: z.number(),
    proporsiSore: z.number(),
    waktuPagi: time,
    waktuSore: time,
    catatan: z.string().nullable(),
    items: z.array(
      z.object({ flockId: z.int(), flock: z.string(), pipaId: z.int(), pipa: z.string(), jumlahAyam: z.int(), perEkor: z.int() }),
    ),
    sisa: z.array(z.object({ flockId: z.int(), sisaKg: z.number() })),
  })
  .meta({ id: "PemberianPakanDetail" });

export const pakanDraftSchema = z
  .object({ umurAyam: z.int().nullable(), items: pakanDetailSchema.shape.items })
  .meta({ id: "PemberianPakanDraft" });

export const pakanListSummarySchema = z.object({ total: z.int() }).meta({ id: "PemberianPakanListSummary" });
