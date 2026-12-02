import { z } from "zod";
import { listQuerySchema } from "./list.js";

const id = z.coerce.number().int().positive().meta({ example: 1 });
const bodyId = z.int().positive().meta({ example: 1 });
const date = z.iso.date().meta({ example: "2026-10-22" });
const butir = z.int().min(0).max(1_000_000);
const kg = z.number().min(0).max(1_000_000).multipleOf(0.001);

const jumlah = {
  jumlahBagus: butir,
  jumlahPutih: butir,
  jumlahReject: butir,
  beratBagus: kg.meta({ description: "kg" }),
  beratPutih: kg,
  beratReject: kg,
};

export const telurIdParamSchema = z.object({ id });
export const telurDraftQuerySchema = z.object({ kandangId: id, tanggal: date });

export const telurListQuerySchema = listQuerySchema.extend({
  sort: z.enum(["tanggal", "kandang"]).optional().meta({ description: "Default: newest date first" }),
  kandangId: id.optional(),
  dateStart: date.optional(),
  dateEnd: date.optional(),
});

export const telurInputSchema = z
  .object({
    tanggal: date,
    kandangId: bodyId,
    umurAyam: z.int().min(0).max(1000).meta({ example: 33, description: "Weeks" }),
    jumlahAyam: z.int().min(0).max(10_000_000),
    jumlahAyamPengadaan: z.int().min(0).max(10_000_000),
    userCreatorId: bodyId.nullable().default(null),
    items: z
      .array(z.object({ flockId: bodyId, ...jumlah }))
      .min(1)
      .refine((items) => new Set(items.map((i) => i.flockId)).size === items.length, "Flock tidak boleh ganda"),
  })
  .meta({ id: "ProduksiTelurInput" });

const rasio = z.number().nullable();

export const telurRowSchema = z
  .object({
    id: z.int(),
    tanggal: date,
    kandangId: z.int(),
    kandang: z.string(),
    pencatat: z.string().nullable(),
    umurAyam: z.int(),
    jumlahAyam: z.int(),
    jumlahAyamPengadaan: z.int(),
    ...jumlah,
    totalButir: z.int(),
    totalBerat: z.number(),
    hhp: rasio.meta({ description: "Percent: eggs / procured birds" }),
    hdp: rasio.meta({ description: "Percent: eggs / living birds" }),
    fcr: rasio.meta({ description: "Feed consumed / total egg weight. Null until the feed leftover is recorded" }),
    eggWeight: rasio.meta({ description: "Grams per good egg" }),
    eggMass: rasio.meta({ description: "HHP x egg weight, grams" }),
  })
  .meta({ id: "ProduksiTelurRow" });

const itemSchema = z.object({ flockId: z.int(), flock: z.string(), ...jumlah });

export const telurDetailSchema = telurRowSchema
  .extend({ userCreatorId: z.int().nullable(), items: z.array(itemSchema) })
  .meta({ id: "ProduksiTelurDetail" });

export const telurDraftSchema = z
  .object({
    umurAyam: z.int().nullable(),
    jumlahAyam: z.int().nullable(),
    jumlahAyamPengadaan: z.int().nullable(),
    items: z.array(itemSchema),
  })
  .meta({ id: "ProduksiTelurDraft" });

export const telurListSummarySchema = z.object({ total: z.int() }).meta({ id: "ProduksiTelurListSummary" });
