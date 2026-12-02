import { requirePermission } from "../middlewares/auth.js";
import { Router } from "express";
import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";
import { toListResponse, toPageArgs } from "../lib/list.js";
import { prisma } from "../lib/prisma.js";
import {
  duplicatePakanSchema,
  pakanDraftQuerySchema,
  pakanIdParamSchema,
  pakanListQuerySchema,
  perhitunganInputSchema,
  sisaPakanInputSchema,
} from "../schemas/pemberian-pakan.js";

const metricTable = Prisma.raw(`\`${env.SPMS_DATABASE_NAME}\`.strain_standart_metric`);

const include = {
  kandang: { select: { nama: true, strainId: true } },
  jenisPakan: { select: { nama: true } },
  userCreator: { select: { name: true, email: true } },
  userExecutor: { select: { name: true, email: true } },
  items: {
    include: { flock: { select: { nama: true } }, pipa: { select: { nama: true } } },
    orderBy: [{ flockId: "asc" }, { pipaId: "asc" }],
  },
  sisaPakan: true,
} satisfies Prisma.PerhitunganPakanInclude;

type Row = Prisma.PerhitunganPakanGetPayload<{ include: typeof include }>;

/** `DATE` and `TIME` columns arrive as UTC Dates. */
const toDate = (value: Date) => value.toISOString().slice(0, 10);
const toTime = (value: Date) => value.toISOString().slice(11, 16);
const fromTime = (value: string) => new Date(`1970-01-01T${value}:00Z`);
const userName = (user: { name: string | null; email: string } | null) => user && (user.name ?? user.email);

/** Standard grams per bird of each row's strain and age, keyed `strainId:umur`. Read from SPMS. */
async function standards(rows: Row[]) {
  if (!rows.length) return new Map<string, number>();
  const pairs = rows.map((r) => Prisma.sql`(${r.kandang.strainId}, ${r.umurAyam})`);
  const metrics = await prisma.$queryRaw<{ strain_id: bigint; umur: number; mean: Prisma.Decimal | null }[]>`
    SELECT strain_id, umur, feed_in_take_mean AS mean FROM ${metricTable}
    WHERE (strain_id, umur) IN (${Prisma.join(pairs)})`;
  return new Map(
    metrics.filter((m) => m.mean !== null).map((m) => [`${Number(m.strain_id)}:${Number(m.umur)}`, Number(m.mean)]),
  );
}

/** One row of the combined table: calculation, feeding, leftover, and daily recap. */
function toRow(row: Row, standard: Map<string, number>) {
  const jumlahAyam = row.items.reduce((sum, i) => sum + i.jumlahAyam, 0);
  const pemberianKg = row.items.reduce((sum, i) => sum + i.jumlahAyam * i.pemberianPakanPerEkor, 0) / 1000;
  const sisaKg = row.sisaPakan.length ? row.sisaPakan.reduce((sum, s) => sum + Number(s.sisaPakanPerFlockKg), 0) : null;
  const konsumsiKg = sisaKg === null ? null : pemberianKg - sisaKg;
  const perEkorStandar = standard.get(`${row.kandang.strainId}:${row.umurAyam}`) ?? null;
  return {
    id: row.id,
    tanggal: toDate(row.tanggal),
    kandangId: row.kandangId,
    kandang: row.kandang.nama,
    jenisPakan: row.jenisPakan.nama,
    pencatat: userName(row.userCreator),
    pelaksana: userName(row.userExecutor),
    umurAyam: row.umurAyam,
    jumlahAyam,
    pemberianKg,
    sisaKg,
    konsumsiKg,
    perEkorRealisasi: konsumsiKg === null || !jumlahAyam ? null : (konsumsiKg * 1000) / jumlahAyam,
    perEkorStandar,
    perKandangStandarKg: perEkorStandar === null ? null : (perEkorStandar * jumlahAyam) / 1000,
  };
}

async function findDetail(id: number) {
  const row = await prisma.perhitunganPakan.findUniqueOrThrow({ where: { id }, include });
  return {
    ...toRow(row, await standards([row])),
    jenisPakanId: row.jenisPakanId,
    userCreatorId: row.userCreatorId,
    userExecutorId: row.userExecutorId,
    proporsiPagi: Number(row.proporsiPemberianPagi),
    proporsiSore: Number(row.proporsiPemberianSore),
    waktuPagi: toTime(row.waktuPemberianPagi),
    waktuSore: toTime(row.waktuPemberianSore),
    catatan: row.catatan,
    items: row.items.map((i) => ({
      flockId: i.flockId,
      flock: i.flock.nama,
      pipaId: i.pipaId,
      pipa: i.pipa.nama,
      jumlahAyam: i.jumlahAyam,
      perEkor: i.pemberianPakanPerEkor,
    })),
    sisa: row.sisaPakan.map((s) => ({ flockId: s.flockId, sisaKg: Number(s.sisaPakanPerFlockKg) })),
  };
}

const fail = (message: string, status = 400) => Object.assign(new Error(message), { status });

async function assertDateFree(kandangId: number, tanggal: string, exceptId?: number) {
  const taken = await prisma.perhitunganPakan.count({
    where: { kandangId, tanggal: new Date(tanggal), id: { not: exceptId } },
  });
  if (taken) throw fail("Perhitungan pakan untuk tanggal dan kandang ini sudah ada", 409);
}

async function assertUser(id: number | null) {
  if (id !== null && !(await prisma.user.count({ where: { id } }))) throw fail("User not found");
}

type Input = ReturnType<typeof perhitunganInputSchema.parse>;

/** Validates references and turns the body into column values plus item rows. */
async function toData(input: Input) {
  const [kandang, jenis, pipas] = await Promise.all([
    prisma.kandang.count({ where: { id: input.kandangId } }),
    prisma.jenisPakan.count({ where: { id: input.jenisPakanId } }),
    prisma.pipa.findMany({ where: { flock: { kandangId: input.kandangId } }, select: { id: true, flockId: true } }),
    assertUser(input.userCreatorId),
  ]);
  if (!kandang) throw fail("Kandang not found");
  if (!jenis) throw fail("Jenis pakan not found");
  const flockOf = new Map(pipas.map((p) => [p.id, p.flockId]));
  const items = input.items.map((item) => {
    const flockId = flockOf.get(item.pipaId);
    if (flockId === undefined) throw fail("Pipa not found in this kandang");
    return { flockId, pipaId: item.pipaId, jumlahAyam: item.jumlahAyam, pemberianPakanPerEkor: item.perEkor };
  });
  const data = {
    tanggal: new Date(input.tanggal),
    umurAyam: input.umurAyam,
    jenisPakanId: input.jenisPakanId,
    userCreatorId: input.userCreatorId,
    proporsiPemberianPagi: input.proporsiPagi,
    proporsiPemberianSore: input.proporsiSore,
    waktuPemberianPagi: fromTime(input.waktuPagi),
    waktuPemberianSore: fromTime(input.waktuSore),
    catatan: input.catatan,
  };
  return { data, items };
}

/**
 * Starting values of a new calculation. There is no population module yet, so bird counts and age
 * come from the kandang's latest earlier calculation; the user can correct them.
 */
async function draft(kandangId: number, tanggal: Date) {
  const [pipas, previous] = await Promise.all([
    prisma.pipa.findMany({
      where: { flock: { kandangId } },
      include: { flock: { select: { nama: true } } },
      orderBy: [{ flockId: "asc" }, { id: "asc" }],
    }),
    prisma.perhitunganPakan.findFirst({
      where: { kandangId, tanggal: { lt: tanggal } },
      orderBy: { tanggal: "desc" },
      include: { items: true },
    }),
  ]);
  const last = new Map(previous?.items.map((i) => [i.pipaId, i]));
  const weeks = previous ? Math.floor((tanggal.getTime() - previous.tanggal.getTime()) / (7 * 86_400_000)) : 0;
  return {
    umurAyam: previous ? previous.umurAyam + weeks : null,
    items: pipas.map((p) => ({
      flockId: p.flockId,
      flock: p.flock.nama,
      pipaId: p.id,
      pipa: p.nama,
      jumlahAyam: last.get(p.id)?.jumlahAyam ?? 0,
      perEkor: last.get(p.id)?.pemberianPakanPerEkor ?? 0,
    })),
  };
}

export const pemberianPakanRouter = Router();

pemberianPakanRouter.get("/", requirePermission("pakan.read"), async (req, res) => {
  const query = pakanListQuerySchema.parse(req.query);
  const { search, sort, order, kandangId, jenisPakanId, dateStart, dateEnd } = query;
  const where: Prisma.PerhitunganPakanWhereInput = {
    kandangId,
    jenisPakanId,
    tanggal: { gte: dateStart ? new Date(dateStart) : undefined, lte: dateEnd ? new Date(dateEnd) : undefined },
    ...(search && {
      OR: [
        { kandang: { nama: { contains: search } } },
        { userCreator: { name: { contains: search } } },
        { userExecutor: { name: { contains: search } } },
      ],
    }),
  };
  const primary: Prisma.PerhitunganPakanOrderByWithRelationInput =
    sort === "kandang" ? { kandang: { nama: order } } : sort === "jenisPakan" ? { jenisPakan: { nama: order } } : { tanggal: sort ? order : "desc" };

  const [rows, filtered, total] = await Promise.all([
    prisma.perhitunganPakan.findMany({ where, include, orderBy: [primary, { tanggal: "desc" }, { id: "desc" }], ...toPageArgs(query) }),
    prisma.perhitunganPakan.count({ where }),
    prisma.perhitunganPakan.count(),
  ]);
  const standard = await standards(rows);
  res.json(toListResponse(rows.map((r) => toRow(r, standard)), filtered, query, { total }));
});

pemberianPakanRouter.get("/draft", requirePermission("pakan.create", "pakan.update"), async (req, res) => {
  const { kandangId, tanggal } = pakanDraftQuerySchema.parse(req.query);
  res.json(await draft(kandangId, new Date(tanggal)));
});

pemberianPakanRouter.get("/:id", requirePermission("pakan.read"), async (req, res) => {
  const { id } = pakanIdParamSchema.parse(req.params);
  res.json(await findDetail(id));
});

pemberianPakanRouter.post("/", requirePermission("pakan.create"), async (req, res) => {
  const input = perhitunganInputSchema.parse(req.body);
  const { data, items } = await toData(input);
  await assertDateFree(input.kandangId, input.tanggal);
  const { id } = await prisma.perhitunganPakan.create({
    data: { ...data, kandangId: input.kandangId, items: { create: items } },
  });
  res.status(201).json(await findDetail(id));
});

// Edits the calculation. The kandang is fixed once created.
pemberianPakanRouter.put("/:id/perhitungan", requirePermission("pakan.update"), async (req, res) => {
  const { id } = pakanIdParamSchema.parse(req.params);
  const input = perhitunganInputSchema.parse(req.body);
  const current = await prisma.perhitunganPakan.findUniqueOrThrow({ where: { id } });
  if (current.kandangId !== input.kandangId) throw fail("Kandang tidak bisa diubah");
  const { data, items } = await toData(input);
  await assertDateFree(current.kandangId, input.tanggal, id);
  await prisma.$transaction([
    prisma.perhitunganPakan.update({ where: { id }, data: { ...data, items: { deleteMany: {}, create: items } } }),
    // A flock that left the calculation cannot keep a leftover.
    prisma.pemberianPakanSisaPakan.deleteMany({
      where: { perhitunganPakanId: id, flockId: { notIn: items.map((i) => i.flockId) } },
    }),
  ]);
  res.json(await findDetail(id));
});

// Records the feeding: leftover per flock and who did it.
pemberianPakanRouter.put("/:id/sisa", requirePermission("pakan.update"), async (req, res) => {
  const { id } = pakanIdParamSchema.parse(req.params);
  const { userExecutorId, items } = sisaPakanInputSchema.parse(req.body);
  const row = await prisma.perhitunganPakan.findUniqueOrThrow({ where: { id }, include: { items: true } });
  await assertUser(userExecutorId);
  if (items.some((s) => !row.items.some((i) => i.flockId === s.flockId))) {
    throw fail("Flock not found in this calculation");
  }
  await prisma.$transaction([
    prisma.perhitunganPakan.update({ where: { id }, data: { userExecutorId } }),
    ...items.map(({ flockId, sisaKg }) =>
      prisma.pemberianPakanSisaPakan.upsert({
        where: { perhitunganPakanId_flockId: { perhitunganPakanId: id, flockId } },
        create: { perhitunganPakanId: id, flockId, sisaPakanPerFlockKg: sisaKg },
        update: { sisaPakanPerFlockKg: sisaKg },
      }),
    ),
  ]);
  res.json(await findDetail(id));
});

pemberianPakanRouter.delete("/:id/sisa", requirePermission("pakan.delete"), async (req, res) => {
  const { id } = pakanIdParamSchema.parse(req.params);
  await prisma.perhitunganPakan.update({ where: { id }, data: { userExecutorId: null, sisaPakan: { deleteMany: {} } } });
  res.status(204).end();
});

// Copies a calculation to another date. Per-pipa amounts are only copied within the same kandang.
pemberianPakanRouter.post("/:id/duplicate", requirePermission("pakan.create"), async (req, res) => {
  const { id } = pakanIdParamSchema.parse(req.params);
  const { tanggal, kandangId } = duplicatePakanSchema.parse(req.body);
  const source = await prisma.perhitunganPakan.findUniqueOrThrow({ where: { id }, include: { items: true } });
  await assertDateFree(kandangId, tanggal);
  const start = await draft(kandangId, new Date(tanggal));
  const sameKandang = kandangId === source.kandangId;
  if (!sameKandang && !start.items.length) throw fail("Kandang tujuan belum punya pipa");
  const { jenisPakanId, proporsiPemberianPagi, proporsiPemberianSore, waktuPemberianPagi, waktuPemberianSore, catatan } = source;
  const created = await prisma.perhitunganPakan.create({
    data: {
      tanggal: new Date(tanggal),
      kandangId,
      umurAyam: start.umurAyam ?? source.umurAyam,
      jenisPakanId,
      proporsiPemberianPagi,
      proporsiPemberianSore,
      waktuPemberianPagi,
      waktuPemberianSore,
      catatan,
      items: {
        create: sameKandang
          ? source.items.map(({ flockId, pipaId, jumlahAyam, pemberianPakanPerEkor }) => ({ flockId, pipaId, jumlahAyam, pemberianPakanPerEkor }))
          : start.items.map(({ flockId, pipaId, jumlahAyam, perEkor }) => ({ flockId, pipaId, jumlahAyam, pemberianPakanPerEkor: perEkor })),
      },
    },
  });
  res.status(201).json(await findDetail(created.id));
});

pemberianPakanRouter.delete("/:id", requirePermission("pakan.delete"), async (req, res) => {
  const { id } = pakanIdParamSchema.parse(req.params);
  // Items and leftovers cascade.
  await prisma.perhitunganPakan.delete({ where: { id } });
  res.status(204).end();
});
