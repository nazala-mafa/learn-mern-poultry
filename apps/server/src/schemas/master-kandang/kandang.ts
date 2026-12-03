import { z } from "zod";
import { listQuerySchema } from "../list.js";
import { strainSchema } from "./strain.js";

const id = z.coerce.number().int().positive().meta({ example: 1 });
const nama = z.string().trim().min(1).max(100);
const count = z.int().min(1).max(50);
const kapasitas = z.int().min(1).max(100_000).meta({ example: 252 });

export const idParamSchema = z.object({ id });
export const flockParamSchema = idParamSchema.extend({ flockId: id });
export const pipaParamSchema = flockParamSchema.extend({ pipaId: id });

const kandangFields = {
  strainId: z.int().positive().meta({ example: 1 }),
  userIds: z.array(z.int().positive()).meta({ description: "Anak kandang" }),
  nama: nama.meta({ example: "Tamago Batch 1" }),
};

export const createKandangSchema = z
  .object({
    ...kandangFields,
    userIds: kandangFields.userIds.default([]),
    generateFlock: z
      .object({
        nama: nama.meta({ example: "Flock" }),
        banyak: count.meta({ example: 4 }),
        generatePipa: z
          .object({ nama: nama.meta({ example: "Pipa" }), banyakPerFlock: count, kapasitas })
          .optional(),
      })
      .optional(),
  })
  .meta({ id: "CreateKandangInput" });

/** Replaces the kandang's own fields; flocks are managed through their own endpoints. */
export const updateKandangSchema = z.object(kandangFields).meta({ id: "UpdateKandangInput" });

export const flockInputSchema = z.object({ nama }).meta({ id: "FlockInput" });
export const pipaInputSchema = z.object({ nama, kapasitas }).meta({ id: "PipaInput" });

export const kandangSchema = z
  .object({
    id: z.int(),
    nama: z.string(),
    strain: strainSchema,
    users: z.array(z.object({ id: z.int(), name: z.string().nullable(), email: z.string() })),
    kapasitas: z.int().meta({ description: "Sum of the capacity of every pipa" }),
  })
  .meta({ id: "Kandang" });

export const kandangDetailSchema = kandangSchema
  .extend({ flocks: z.array(z.object({ id: z.int(), nama: z.string() })) })
  .meta({ id: "KandangDetail" });

export const flockDetailSchema = z
  .object({
    id: z.int(),
    nama: z.string(),
    kandang: kandangSchema,
    pipas: z.array(z.object({ id: z.int(), nama: z.string(), kapasitas: z.int() })),
  })
  .meta({ id: "FlockDetail" });

export const kandangListQuerySchema = listQuerySchema.extend({
  sort: z.enum(["strain", "nama", "kapasitas"]).optional().meta({ description: "Default: oldest first" }),
  strainId: id.optional(),
});

export const kandangListSummarySchema = z.object({ total: z.int() }).meta({ id: "KandangListSummary" });

const total = z.int().min(0);

export const kandangDeleteImpactSchema = z
  .object({
    flock: total,
    pipa: total,
    anakKandang: total.meta({ description: "Assignments only, the user accounts stay" }),
    treatment: total,
    pemberianPakan: total,
    produksiTelur: total,
    pengadaan: total,
    berkas: total,
    populasi: total.meta({ description: "Days with a record" }),
    afkir: total,
    karantina: total,
    sampling: total,
  })
  .meta({ id: "KandangDeleteImpact" });
