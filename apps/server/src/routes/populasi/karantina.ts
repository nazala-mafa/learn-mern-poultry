import { Router } from "express";
import { Prisma } from "../../generated/prisma/client.js";
import { toListResponse, toPageArgs } from "../../lib/list.js";
import { fail, isoDate, saldoKarantina, userName, userSelect } from "../../lib/populasi.js";
import { prisma } from "../../lib/prisma.js";
import { authenticate, requirePermission } from "../../middlewares/auth.js";
import {
  dayParamSchema,
  idParamSchema,
  karantinaCreateSchema,
  karantinaUpdateSchema,
  populasiFilterSchema,
} from "../../schemas/populasi.js";

const include = { kandang: { select: { nama: true } }, userCreator: userSelect } satisfies Prisma.KarantinaAyamInclude;

type Row = Prisma.KarantinaAyamGetPayload<{ include: typeof include }>;

const toRow = ({ kandang, userCreator, userCreatorId, createdAt, updatedAt, ...row }: Row) => ({
  ...row,
  tanggal: isoDate(row.tanggal),
  kandang: kandang.nama,
  pencatat: userName(userCreator),
  pemberianPakan: Number(row.pemberianPakan),
  sisaPakan: Number(row.sisaPakan),
});

const findDetail = async (id: number) => toRow(await prisma.karantinaAyam.findUniqueOrThrow({ where: { id }, include }));

export const karantinaRouter = Router();

karantinaRouter.get("/", requirePermission("populasi.read"), async (req, res) => {
  const query = populasiFilterSchema.parse(req.query);
  const { search, kandangId, dateStart, dateEnd } = query;
  const where: Prisma.KarantinaAyamWhereInput = {
    kandangId,
    tanggal: { gte: dateStart ? new Date(dateStart) : undefined, lte: dateEnd ? new Date(dateEnd) : undefined },
    ...(search && { userCreator: { name: { contains: search } } }),
  };
  const [rows, filtered, total] = await Promise.all([
    prisma.karantinaAyam.findMany({ where, include, orderBy: [{ tanggal: "desc" }, { id: "desc" }], ...toPageArgs(query) }),
    prisma.karantinaAyam.count({ where }),
    prisma.karantinaAyam.count(),
  ]);
  res.json(toListResponse(rows.map(toRow), filtered, query, { total }));
});

// Starting total of a new record: the quarantine balance from the population records.
karantinaRouter.get("/saldo/:kandangId/:tanggal", requirePermission("populasi.create"), async (req, res) => {
  const { kandangId, tanggal } = dayParamSchema.parse(req.params);
  res.json({ totalAyam: await saldoKarantina(prisma, kandangId, new Date(tanggal)) });
});

karantinaRouter.get("/:id", requirePermission("populasi.read"), async (req, res) => {
  res.json(await findDetail(idParamSchema.parse(req.params).id));
});

karantinaRouter.post("/", requirePermission("populasi.create"), async (req, res) => {
  const { tanggal, ...data } = karantinaCreateSchema.parse(req.body);
  const auth = (await authenticate(req, res))!;
  const day = { kandangId: data.kandangId, tanggal: new Date(tanggal) };
  if (!(await prisma.kandang.count({ where: { id: data.kandangId } }))) throw fail("Kandang not found");
  if (await prisma.karantinaAyam.count({ where: day })) throw fail("Data untuk kandang dan tanggal ini sudah ada", 409);
  const { id } = await prisma.karantinaAyam.create({ data: { ...data, tanggal: day.tanggal, userCreatorId: auth.user.id } });
  res.status(201).json(await findDetail(id));
});

// Kandang, date and total are fixed once created.
karantinaRouter.put("/:id", requirePermission("populasi.update"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  await prisma.karantinaAyam.update({ where: { id }, data: karantinaUpdateSchema.parse(req.body) });
  res.json(await findDetail(id));
});
