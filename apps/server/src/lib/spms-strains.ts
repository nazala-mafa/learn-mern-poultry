import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "./prisma.js";

const strainTable = Prisma.raw(`\`${env.SPMS_DATABASE_NAME}\`.strain`);

/** Every strain by id, including soft-deleted ones so existing kandang keep their strain name. */
export const strainsById = async () => {
  const rows = await prisma.$queryRaw<{ id: bigint; nama: string; deleted_at: Date | null }[]>`
    SELECT id, nama, deleted_at FROM ${strainTable}`;
  return new Map(
    rows.map((r) => [Number(r.id), { id: Number(r.id), name: r.nama, deleted: r.deleted_at !== null }]),
  );
};

const metricTable = Prisma.raw(`\`${env.SPMS_DATABASE_NAME}\`.strain_standart_metric`);

/** Standard body weight (grams) of the given strains, keyed by `strainId:week`. */
export const standarBobot = async (strainIds: number[]) => {
  if (!strainIds.length) return new Map<string, { mean: number; min: number; max: number }>();
  const rows = await prisma.$queryRaw<
    { strain_id: bigint; umur: number; berat_badan_mean: unknown; berat_badan_min: unknown; berat_badan_max: unknown }[]
  >`SELECT strain_id, umur, berat_badan_mean, berat_badan_min, berat_badan_max FROM ${metricTable}
    WHERE strain_id IN (${Prisma.join(strainIds)})`;
  return new Map(
    rows
      .filter((r) => r.berat_badan_mean !== null)
      .map((r) => [
        `${r.strain_id}:${r.umur}`,
        { mean: Number(r.berat_badan_mean), min: Number(r.berat_badan_min), max: Number(r.berat_badan_max) },
      ]),
  );
};
