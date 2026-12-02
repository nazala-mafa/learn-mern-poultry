import { z } from "zod";
import { listQuerySchema } from "../list.js";

const nama = z.string().trim().min(1).max(100);
/** Optional text: an empty string or null clears it. */
const text = (max: number) =>
  z.string().trim().max(max).nullable().optional().transform((v) => (v === "" ? null : v));

export const masterIdParamSchema = z.object({ id: z.coerce.number().int().positive().meta({ example: 1 }) });

export const masterInputSchema = z.object({ nama: nama.meta({ example: "Vaksin" }) }).meta({ id: "MasterInput" });

export const masterSchema = z
  .object({ id: z.int(), nama: z.string(), createdAt: z.iso.datetime(), updatedAt: z.iso.datetime() })
  .meta({ id: "Master" });

export const masterListQuerySchema = listQuerySchema.extend({
  sort: z.enum(["nama", "createdAt"]).default("nama"),
});

export const masterListSummarySchema = z.object({ total: z.int() }).meta({ id: "MasterListSummary" });

export const jenisTreatmentInputSchema = masterInputSchema
  .extend({
    warna: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna harus berformat #rrggbb").optional().meta({ example: "#22c55e" }),
  })
  .meta({ id: "JenisTreatmentInput" });

export const jenisTreatmentSchema = masterSchema.extend({ warna: z.string() }).meta({ id: "JenisTreatment" });

export const customerInputSchema = z
  .object({
    nama: nama.meta({ example: "UD Sumber Rejeki" }),
    telepon: z
      .string()
      .trim()
      .max(20)
      .regex(/^(\+?[0-9][0-9 -]*)?$/, "Nomor telepon tidak valid")
      .nullable()
      .optional()
      .transform((v) => (v === "" ? null : v)),
    alamat: text(500),
    catatan: text(500),
    aktif: z.boolean().optional(),
  })
  .meta({ id: "CustomerAyamAfkirInput" });

export const customerSchema = masterSchema
  .extend({
    telepon: z.string().nullable(),
    alamat: z.string().nullable(),
    catatan: z.string().nullable(),
    aktif: z.boolean(),
  })
  .meta({ id: "CustomerAyamAfkir" });

export const customerListQuerySchema = masterListQuerySchema.extend({
  aktif: z.enum(["true", "false"]).optional(),
});

export const customerListSummarySchema = z
  .object({ total: z.int(), aktif: z.int() })
  .meta({ id: "CustomerAyamAfkirListSummary" });
