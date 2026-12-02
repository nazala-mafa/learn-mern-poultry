import { z } from "zod";

const date = z.iso.date().meta({ example: "2026-10-22" });
const num = z.number().nullable();

export const dashboardKandangQuerySchema = z.object({
  kandangId: z.coerce.number().int().positive().meta({ example: 1 }),
  dateStart: date.optional(),
  dateEnd: date.optional(),
});

const metrics = z.object({ hdp: num, hhp: num, eggWeight: num, eggMass: num, fcr: num, feed: num });

export const dashboardKandangSchema = z
  .object({
    weeks: z.array(
      metrics.extend({
        umur: z.int().meta({ description: "Age in weeks" }),
        mulai: date.meta({ description: "First recorded day of that age" }),
        mati: z.int(),
        afkir: z.int(),
        standar: metrics.meta({ description: "Strain standard (mean) of that age" }),
      }),
    ),
    summary: z.object({
      kandang: z.string(),
      ayamAwal: z.int(),
      mati: z.int(),
      afkir: z.int(),
      hidup: z.int(),
      standarMati: num.meta({ description: "Percent, at `standarUmur`" }),
      standarUmur: z.int().nullable(),
      dataTerakhir: date.nullable(),
    }),
  })
  .meta({ id: "DashboardKandang" });
