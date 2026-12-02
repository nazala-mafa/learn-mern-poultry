import { Router } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { toListResponse, toPageArgs } from "../lib/list.js";
import { fail, isoDate, umurAyam, userName, userSelect } from "../lib/populasi.js";
import { prisma } from "../lib/prisma.js";
import { standarBobot } from "../lib/spms-strains.js";
import { requirePermission, type AuthContext } from "../middlewares/auth.js";
import {
  samplingDraftQuerySchema,
  samplingIdParamSchema,
  samplingInputSchema,
  samplingListQuerySchema,
} from "../schemas/sampling-bobot.js";

const include = {
  kandang: { select: { nama: true, strainId: true } },
  userCreator: userSelect,
  ekor: { orderBy: { id: "asc" } },
} satisfies Prisma.SamplingBobotInclude;

type Row = Prisma.SamplingBobotGetPayload<{ include: typeof include }>;

/** Average, the ±10% range around it and the share of birds inside that range. */
function statistik(bobot: number[]) {
  // Whole grams keep the range boundaries exact.
  const gram = bobot.map((b) => Math.round(b * 1000));
  const n = gram.length;
  const total = gram.reduce((sum, g) => sum + g, 0);
  const masukRange = gram.filter((g) => g * n * 10 >= total * 9 && g * n * 10 <= total * 11).length;
  return {
    jumlahSampling: n,
    rataRata: n ? total / n / 1000 : null,
    rangeMin: n ? (total * 0.9) / n / 1000 : null,
    rangeMax: n ? (total * 1.1) / n / 1000 : null,
    masukRange,
    uniformity: n ? (masukRange * 100) / n : null,
  };
}

async function toRows(rows: Row[]) {
  const standar = await standarBobot([...new Set(rows.map((r) => r.kandang.strainId))]);
  return rows.map((row) => {
    const s = standar.get(`${row.kandang.strainId}:${row.umurAyam}`);
    return {
      id: row.id,
      tanggal: isoDate(row.tanggal),
      kandangId: row.kandangId,
      kandang: row.kandang.nama,
      pencatat: userName(row.userCreator),
      umurAyam: row.umurAyam,
      jumlahAyam: row.jumlahAyam,
      standar: s ? s.mean / 1000 : null,
      standarMin: s ? s.min / 1000 : null,
      standarMax: s ? s.max / 1000 : null,
      ...statistik(row.ekor.map((e) => Number(e.bobotKg))),
    };
  });
}

async function findDetail(id: number) {
  const row = await prisma.samplingBobot.findUniqueOrThrow({ where: { id }, include });
  const [data] = await toRows([row]);
  return { ...data, bobot: row.ekor.map((e) => Number(e.bobotKg)) };
}

/** Validates the kandang and the one-record-per-day rule. */
async function check(kandangId: number, tanggal: Date, exceptId?: number) {
  const [kandang, taken] = await Promise.all([
    prisma.kandang.count({ where: { id: kandangId } }),
    prisma.samplingBobot.count({ where: { kandangId, tanggal, id: { not: exceptId } } }),
  ]);
  if (!kandang) throw fail("Kandang not found");
  if (taken) throw fail("Data sampling bobot ayam untuk tanggal dan kandang ini sudah ada", 409);
}

function parseInput(body: unknown) {
  const { tanggal, bobot, ...data } = samplingInputSchema.parse(body);
  return { data: { ...data, tanggal: new Date(tanggal) }, ekor: bobot.map((bobotKg) => ({ bobotKg })) };
}

export const samplingBobotRouter = Router();

samplingBobotRouter.get("/", requirePermission("sampling.read"), async (req, res) => {
  const query = samplingListQuerySchema.parse(req.query);
  const { search, sort, order, kandangId, dateStart, dateEnd } = query;
  const where: Prisma.SamplingBobotWhereInput = {
    kandangId,
    tanggal: { gte: dateStart ? new Date(dateStart) : undefined, lte: dateEnd ? new Date(dateEnd) : undefined },
    ...(search && {
      OR: [{ kandang: { nama: { contains: search } } }, { userCreator: { name: { contains: search } } }],
    }),
  };
  const primary: Prisma.SamplingBobotOrderByWithRelationInput =
    sort === "kandang" ? { kandang: { nama: order } } : { tanggal: sort ? order : "desc" };

  const [rows, filtered, total] = await Promise.all([
    prisma.samplingBobot.findMany({ where, include, orderBy: [primary, { tanggal: "desc" }, { id: "desc" }], ...toPageArgs(query) }),
    prisma.samplingBobot.count({ where }),
    prisma.samplingBobot.count(),
  ]);
  res.json(toListResponse(await toRows(rows), filtered, query, { total }));
});

/** Age and living birds of a kandang on a day, to prefill the form. */
samplingBobotRouter.get("/draft", requirePermission("sampling.read"), async (req, res) => {
  const { kandangId, tanggal: day } = samplingDraftQuerySchema.parse(req.query);
  const tanggal = new Date(day);
  const latest = await prisma.populasiAyam.findFirst({ where: { kandangId, tanggal: { lte: tanggal } }, orderBy: { tanggal: "desc" } });
  const sum = latest && (await prisma.populasiAyam.aggregate({ where: { kandangId, tanggal: latest.tanggal }, _sum: { ayamSehat: true } }));
  res.json({ umurAyam: await umurAyam(prisma, kandangId, tanggal), jumlahAyam: sum?._sum.ayamSehat ?? null });
});

samplingBobotRouter.get("/:id", requirePermission("sampling.read"), async (req, res) => {
  const { id } = samplingIdParamSchema.parse(req.params);
  res.json(await findDetail(id));
});

samplingBobotRouter.post("/", requirePermission("sampling.create"), async (req, res) => {
  const { data, ekor } = parseInput(req.body);
  await check(data.kandangId, data.tanggal);
  const { id } = await prisma.samplingBobot.create({
    data: { ...data, userCreatorId: (res.locals.auth as AuthContext).user.id, ekor: { create: ekor } },
  });
  res.status(201).json(await findDetail(id));
});

// The recorder stays whoever created the record.
samplingBobotRouter.put("/:id", requirePermission("sampling.update"), async (req, res) => {
  const { id } = samplingIdParamSchema.parse(req.params);
  const { data, ekor } = parseInput(req.body);
  await check(data.kandangId, data.tanggal, id);
  await prisma.samplingBobot.update({ where: { id }, data: { ...data, ekor: { deleteMany: {}, create: ekor } } });
  res.json(await findDetail(id));
});

samplingBobotRouter.delete("/:id", requirePermission("sampling.delete"), async (req, res) => {
  const { id } = samplingIdParamSchema.parse(req.params);
  // The weights cascade.
  await prisma.samplingBobot.delete({ where: { id } });
  res.status(204).end();
});
