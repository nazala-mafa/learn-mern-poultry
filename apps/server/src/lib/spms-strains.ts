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
