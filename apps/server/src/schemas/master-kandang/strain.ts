import { z } from "zod";
import { listQuerySchema } from "../list.js";

export const strainSchema = z
  .object({ id: z.int().meta({ example: 1 }), name: z.string().meta({ example: "Lohmann" }) })
  .meta({ id: "Strain" });

const value = z.number().nullable();
const range = z.object({ min: value, max: value, mean: value }).meta({ id: "MetricRange" });

export const strainMetricSchema = z
  .object({
    id: z.int().meta({ example: 1 }),
    age: z.int().meta({ example: 13, description: "Age in weeks" }),
    hdp: range,
    hhp: range,
    eggWeight: range,
    eggMass: range,
    feedIntake: range,
    fcr: range,
    bodyWeight: range,
    mortality: range,
  })
  .meta({ id: "StrainMetric" });

export const strainIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

export const strainListQuerySchema = listQuerySchema.extend({
  sort: z.enum(["id", "name"]).default("id"),
});

export const strainListSummarySchema = z
  .object({ total: z.int().meta({ example: 4 }) })
  .meta({ id: "StrainListSummary" });

export type Strain = z.infer<typeof strainSchema>;
export type StrainMetric = z.infer<typeof strainMetricSchema>;
