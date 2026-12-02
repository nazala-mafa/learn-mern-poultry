import { z } from "zod";
import { listQuerySchema } from "./list.js";

const id = z.coerce.number().int().positive().meta({ example: 1 });
const date = z.iso.date().meta({ example: "2026-10-22" });
const bobot = z.number().positive().max(20).multipleOf(0.001).meta({ example: 1.2, description: "kg" });

export const samplingIdParamSchema = z.object({ id });
export const samplingDraftQuerySchema = z.object({ kandangId: id, tanggal: date });

export const samplingListQuerySchema = listQuerySchema.extend({
  sort: z.enum(["tanggal", "kandang"]).optional().meta({ description: "Default: newest date first" }),
  kandangId: id.optional(),
  dateStart: date.optional(),
  dateEnd: date.optional(),
});

export const samplingInputSchema = z
  .object({
    tanggal: date,
    kandangId: z.int().positive(),
    umurAyam: z.int().min(0).max(1000).meta({ example: 18, description: "Weeks" }),
    jumlahAyam: z.int().min(0).max(10_000_000),
    bobot: z.array(bobot).min(1).max(2000),
  })
  .meta({ id: "SamplingBobotInput" });

const angka = z.number().nullable();

export const samplingRowSchema = z
  .object({
    id: z.int(),
    tanggal: date,
    kandangId: z.int(),
    kandang: z.string(),
    pencatat: z.string().nullable(),
    umurAyam: z.int(),
    jumlahAyam: z.int(),
    jumlahSampling: z.int(),
    standar: angka.meta({ description: "kg, from the strain standard of that age" }),
    standarMin: angka,
    standarMax: angka,
    rataRata: angka,
    rangeMin: angka.meta({ description: "Average - 10%" }),
    rangeMax: angka.meta({ description: "Average + 10%" }),
    masukRange: z.int(),
    uniformity: angka.meta({ description: "Percent of sampled birds within the range" }),
  })
  .meta({ id: "SamplingBobotRow" });

export const samplingDetailSchema = samplingRowSchema.extend({ bobot: z.array(z.number()) }).meta({ id: "SamplingBobotDetail" });

export const samplingDraftSchema = z
  .object({ umurAyam: z.int().nullable(), jumlahAyam: z.int().nullable() })
  .meta({ id: "SamplingBobotDraft" });

export const samplingListSummarySchema = z.object({ total: z.int() }).meta({ id: "SamplingBobotListSummary" });
