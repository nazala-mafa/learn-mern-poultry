import { requirePermission, type AuthContext } from "../middlewares/auth.js";
import { Router } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { toListResponse, toPageArgs } from "../lib/list.js";
import { prisma } from "../lib/prisma.js";
import {
  telurDraftQuerySchema,
  telurIdParamSchema,
  telurInputSchema,
  telurListQuerySchema,
} from "../schemas/produksi-telur.js";

const include = {
  kandang: { select: { nama: true } },
  userCreator: { select: { name: true, email: true } },
  items: { include: { flock: { select: { nama: true } } }, orderBy: { flockId: "asc" } },
} satisfies Prisma.ProduksiTelurInclude;

type Row = Prisma.ProduksiTelurGetPayload<{ include: typeof include }>;

const WEEK = 7 * 86_400_000;
const keyOf = (kandangId: number, tanggal: Date) => `${kandangId}:${tanggal.getTime()}`;
const ratio = (a: number, b: number) => (b ? a / b : null);

/** Feed consumed (kg) on each row's day. Absent until that day's leftover is recorded. */
async function consumption(rows: Row[]) {
  if (!rows.length) return new Map<string, number>();
  const feeds = await prisma.perhitunganPakan.findMany({
    where: { OR: rows.map(({ kandangId, tanggal }) => ({ kandangId, tanggal })) },
    include: { items: true, sisaPakan: true },
  });
  return new Map(
    feeds
      .filter((f) => f.sisaPakan.length)
      .map((f) => [
        keyOf(f.kandangId, f.tanggal),
        f.items.reduce((sum, i) => sum + i.jumlahAyam * i.pemberianPakanPerEkor, 0) / 1000 -
          f.sisaPakan.reduce((sum, s) => sum + Number(s.sisaPakanPerFlockKg), 0),
      ]),
  );
}

const toItem = (i: Row["items"][number]) => ({
  flockId: i.flockId,
  flock: i.flock.nama,
  jumlahBagus: i.jumlahBagus,
  jumlahPutih: i.jumlahPutih,
  jumlahReject: i.jumlahReject,
  beratBagus: Number(i.beratBagus),
  beratPutih: Number(i.beratPutih),
  beratReject: Number(i.beratReject),
});

/** One row of the combined table: the harvest and its daily recap. */
function toRow(row: Row, feed: Map<string, number>) {
  const items = row.items.map(toItem);
  const sum = (key: "jumlahBagus" | "jumlahPutih" | "jumlahReject" | "beratBagus" | "beratPutih" | "beratReject") =>
    Math.round(items.reduce((total, i) => total + i[key], 0) * 1000) / 1000;
  const jumlahBagus = sum("jumlahBagus");
  const jumlahPutih = sum("jumlahPutih");
  const jumlahReject = sum("jumlahReject");
  const beratBagus = sum("beratBagus");
  const beratPutih = sum("beratPutih");
  const beratReject = sum("beratReject");
  const totalButir = jumlahBagus + jumlahPutih + jumlahReject;
  const totalBerat = Math.round((beratBagus + beratPutih + beratReject) * 1000) / 1000;
  const hhp = ratio(totalButir * 100, row.jumlahAyamPengadaan);
  const eggWeight = ratio(beratBagus * 1000, jumlahBagus);
  const konsumsi = feed.get(keyOf(row.kandangId, row.tanggal));
  return {
    id: row.id,
    tanggal: row.tanggal.toISOString().slice(0, 10),
    kandangId: row.kandangId,
    kandang: row.kandang.nama,
    pencatat: row.userCreator && (row.userCreator.name ?? row.userCreator.email),
    umurAyam: row.umurAyam,
    jumlahAyam: row.jumlahAyam,
    jumlahAyamPengadaan: row.jumlahAyamPengadaan,
    jumlahBagus,
    jumlahPutih,
    jumlahReject,
    beratBagus,
    beratPutih,
    beratReject,
    totalButir,
    totalBerat,
    hhp,
    hdp: ratio(totalButir * 100, row.jumlahAyam),
    fcr: konsumsi === undefined ? null : ratio(konsumsi, totalBerat),
    eggWeight,
    eggMass: hhp === null || eggWeight === null ? null : (hhp * eggWeight) / 100,
  };
}

async function findDetail(id: number) {
  const row = await prisma.produksiTelur.findUniqueOrThrow({ where: { id }, include });
  return { ...toRow(row, await consumption([row])), userCreatorId: row.userCreatorId, items: row.items.map(toItem) };
}

const fail = (message: string, status = 400) => Object.assign(new Error(message), { status });

type Input = ReturnType<typeof telurInputSchema.parse>;

/** Validates references and the one-record-per-day rule. */
async function check(input: Input, exceptId?: number) {
  const [kandang, flocks, taken] = await Promise.all([
    prisma.kandang.count({ where: { id: input.kandangId } }),
    prisma.flock.count({ where: { kandangId: input.kandangId, id: { in: input.items.map((i) => i.flockId) } } }),
    prisma.produksiTelur.count({
      where: { kandangId: input.kandangId, tanggal: new Date(input.tanggal), id: { not: exceptId } },
    }),
  ]);
  if (!kandang) throw fail("Kandang not found");
  if (flocks !== input.items.length) throw fail("Flock not found in this kandang");
  if (taken) throw fail("Produksi telur untuk tanggal dan kandang ini sudah ada", 409);
}

/**
 * Starting values of a new record. Bird counts and age come from the kandang's latest earlier
 * record (or feed calculation for the living birds); the user can correct them.
 */
async function draft(kandangId: number, tanggal: Date) {
  const latest = { where: { kandangId, tanggal: { lte: tanggal } }, orderBy: { tanggal: "desc" } } as const;
  const [flocks, previous, feed] = await Promise.all([
    prisma.flock.findMany({ where: { kandangId }, orderBy: { id: "asc" } }),
    prisma.produksiTelur.findFirst(latest),
    prisma.perhitunganPakan.findFirst({ ...latest, include: { items: true } }),
  ]);
  // Weeks are counted from the first record that had this age, so daily records still advance it.
  const anchor =
    previous &&
    (await prisma.produksiTelur.findFirst({
      where: { kandangId, umurAyam: previous.umurAyam },
      orderBy: { tanggal: "asc" },
    }));
  const birds = feed?.items.reduce((sum, i) => sum + i.jumlahAyam, 0);
  return {
    umurAyam: anchor
      ? anchor.umurAyam + Math.floor((tanggal.getTime() - anchor.tanggal.getTime()) / WEEK)
      : (feed?.umurAyam ?? null),
    jumlahAyam: birds ?? previous?.jumlahAyam ?? null,
    jumlahAyamPengadaan: previous?.jumlahAyamPengadaan ?? null,
    items: flocks.map((f) => ({
      flockId: f.id,
      flock: f.nama,
      jumlahBagus: 0,
      jumlahPutih: 0,
      jumlahReject: 0,
      beratBagus: 0,
      beratPutih: 0,
      beratReject: 0,
    })),
  };
}

export const produksiTelurRouter = Router();

produksiTelurRouter.get("/", requirePermission("telur.read"), async (req, res) => {
  const query = telurListQuerySchema.parse(req.query);
  const { search, sort, order, kandangId, dateStart, dateEnd } = query;
  const where: Prisma.ProduksiTelurWhereInput = {
    kandangId,
    tanggal: { gte: dateStart ? new Date(dateStart) : undefined, lte: dateEnd ? new Date(dateEnd) : undefined },
    ...(search && {
      OR: [{ kandang: { nama: { contains: search } } }, { userCreator: { name: { contains: search } } }],
    }),
  };
  const primary: Prisma.ProduksiTelurOrderByWithRelationInput =
    sort === "kandang" ? { kandang: { nama: order } } : { tanggal: sort ? order : "desc" };

  const [rows, filtered, total] = await Promise.all([
    prisma.produksiTelur.findMany({ where, include, orderBy: [primary, { tanggal: "desc" }, { id: "desc" }], ...toPageArgs(query) }),
    prisma.produksiTelur.count({ where }),
    prisma.produksiTelur.count(),
  ]);
  const feed = await consumption(rows);
  res.json(toListResponse(rows.map((r) => toRow(r, feed)), filtered, query, { total }));
});

produksiTelurRouter.get("/draft", requirePermission("telur.create"), async (req, res) => {
  const { kandangId, tanggal } = telurDraftQuerySchema.parse(req.query);
  res.json(await draft(kandangId, new Date(tanggal)));
});

produksiTelurRouter.get("/:id", requirePermission("telur.read"), async (req, res) => {
  const { id } = telurIdParamSchema.parse(req.params);
  res.json(await findDetail(id));
});

produksiTelurRouter.post("/", requirePermission("telur.create"), async (req, res) => {
  const input = telurInputSchema.parse(req.body);
  await check(input);
  const { items, tanggal, ...data } = input;
  const { id } = await prisma.produksiTelur.create({
    data: {
      ...data,
      tanggal: new Date(tanggal),
      userCreatorId: (res.locals.auth as AuthContext).user.id,
      items: { create: items },
    },
  });
  res.status(201).json(await findDetail(id));
});

// The kandang is fixed once created; the recorder stays whoever created the record.
produksiTelurRouter.put("/:id", requirePermission("telur.update"), async (req, res) => {
  const { id } = telurIdParamSchema.parse(req.params);
  const input = telurInputSchema.parse(req.body);
  const current = await prisma.produksiTelur.findUniqueOrThrow({ where: { id } });
  if (current.kandangId !== input.kandangId) throw fail("Kandang tidak bisa diubah");
  await check(input, id);
  const { items, tanggal, ...data } = input;
  await prisma.produksiTelur.update({
    where: { id },
    data: { ...data, tanggal: new Date(tanggal), items: { deleteMany: {}, create: items } },
  });
  res.json(await findDetail(id));
});

produksiTelurRouter.delete("/:id", requirePermission("telur.delete"), async (req, res) => {
  const { id } = telurIdParamSchema.parse(req.params);
  // Items cascade.
  await prisma.produksiTelur.delete({ where: { id } });
  res.status(204).end();
});
