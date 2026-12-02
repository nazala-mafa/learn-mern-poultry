import { requirePermission } from "../../middlewares/auth.js";
import { Router } from "express";
import { env } from "../../config/env.js";
import { Prisma } from "../../generated/prisma/client.js";
import { toListResponse, toPageArgs } from "../../lib/list.js";
import { prisma } from "../../lib/prisma.js";
import { strainIdParamSchema, strainListQuerySchema, type StrainMetric } from "../../schemas/master-kandang/strain.js";

// Read-only: the tables belong to another app, so they are queried directly and are not part of
// the Prisma schema (migrations must never touch them). The database name is validated in env.ts.
const strainTable = Prisma.raw(`\`${env.SPMS_DATABASE_NAME}\`.strain`);
const metricTable = Prisma.raw(`\`${env.SPMS_DATABASE_NAME}\`.strain_standart_metric`);

type MetricColumn =
  | "hdp" | "hhp" | "egg_weight" | "egg_mass" | "feed_in_take" | "fcr" | "berat_badan" | "mortalitas";
type MetricRow = { id: bigint; umur: number } & Record<`${MetricColumn}_${"min" | "max" | "mean"}`, number | null>;

const range = (row: MetricRow, column: MetricColumn) => ({
  min: row[`${column}_min`],
  max: row[`${column}_max`],
  mean: row[`${column}_mean`],
});

const toMetricDto = (row: MetricRow): StrainMetric => ({
  id: Number(row.id),
  age: row.umur,
  hdp: range(row, "hdp"),
  hhp: range(row, "hhp"),
  eggWeight: range(row, "egg_weight"),
  eggMass: range(row, "egg_mass"),
  feedIntake: range(row, "feed_in_take"),
  fcr: range(row, "fcr"),
  bodyWeight: range(row, "berat_badan"),
  mortality: range(row, "mortalitas"),
});

export const strainsRouter = Router();

// List (soft-deleted strains are hidden)
strainsRouter.get("/", requirePermission("master.read", "kandang.read"), async (req, res) => {
  const query = strainListQuerySchema.parse(req.query);
  const pattern = query.search && `%${query.search.replace(/[\\%_]/g, "\\$&")}%`;
  const where = Prisma.sql`WHERE deleted_at IS NULL ${pattern ? Prisma.sql`AND nama LIKE ${pattern}` : Prisma.empty}`;
  const column = Prisma.raw(query.sort === "name" ? "nama" : "id");
  const direction = Prisma.raw(query.order === "desc" ? "DESC" : "ASC");
  const { skip = 0, take } = toPageArgs(query);
  const limit = take === undefined ? Prisma.empty : Prisma.sql`LIMIT ${take} OFFSET ${skip}`;

  const [rows, [filtered], [all]] = await Promise.all([
    prisma.$queryRaw<{ id: bigint; nama: string }[]>`
      SELECT id, nama FROM ${strainTable} ${where} ORDER BY ${column} ${direction}, id ${limit}`,
    prisma.$queryRaw<[{ total: bigint }]>`SELECT COUNT(*) AS total FROM ${strainTable} ${where}`,
    prisma.$queryRaw<[{ total: bigint }]>`SELECT COUNT(*) AS total FROM ${strainTable} WHERE deleted_at IS NULL`,
  ]);
  const strains = rows.map((r) => ({ id: Number(r.id), name: r.nama }));
  res.json(toListResponse(strains, Number(filtered.total), query, { total: Number(all.total) }));
});

// Standard metrics of one strain, ordered by age
strainsRouter.get("/:id/metrics", requirePermission("master.read", "kandang.read"), async (req, res) => {
  const { id } = strainIdParamSchema.parse(req.params);
  const [strain] = await prisma.$queryRaw<unknown[]>`
    SELECT id FROM ${strainTable} WHERE id = ${id} AND deleted_at IS NULL`;
  if (!strain) {
    res.status(404).json({ message: `Strain ${id} not found` });
    return;
  }
  const rows = await prisma.$queryRaw<MetricRow[]>`
    SELECT id, umur,
      hdp_min,
      hdp_max,
      hdp_mean,
      hhp_min,
      hhp_max,
      hhp_mean,
      egg_weight_min,
      egg_weight_max,
      egg_weight_mean,
      egg_mass_min,
      egg_mass_max,
      egg_mass_mean,
      feed_in_take_min,
      feed_in_take_max,
      feed_in_take_mean,
      fcr_min,
      fcr_max,
      fcr_mean,
      berat_badan_min,
      berat_badan_max,
      berat_badan_mean,
      mortalitas_min,
      mortalitas_max,
      mortalitas_mean
    FROM ${metricTable} WHERE strain_id = ${id} ORDER BY umur, id`;
  res.json(rows.map(toMetricDto));
});
