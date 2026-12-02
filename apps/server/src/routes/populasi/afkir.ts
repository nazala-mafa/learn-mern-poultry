import { Router } from "express";
import { Prisma } from "../../generated/prisma/client.js";
import { toListResponse, toPageArgs } from "../../lib/list.js";
import { isoDate, userName, userSelect } from "../../lib/populasi.js";
import { prisma } from "../../lib/prisma.js";
import { authenticate, requirePermission } from "../../middlewares/auth.js";
import { afkirInputSchema, idParamSchema, populasiFilterSchema } from "../../schemas/populasi.js";

const include = { kandang: { select: { nama: true } }, userPic: userSelect, customer: { select: { nama: true } } } satisfies Prisma.AyamAfkirInclude;

type Row = Prisma.AyamAfkirGetPayload<{ include: typeof include }>;

/** Culled birds per pipa for the given records, from the population rows of the same day. */
async function culled(rows: Row[]) {
  if (!rows.length) return [];
  return prisma.populasiAyam.findMany({
    where: { ayamAfkir: { gt: 0 }, OR: rows.map(({ kandangId, tanggal }) => ({ kandangId, tanggal })) },
    include: { flock: true, pipa: true },
    orderBy: { pipaId: "asc" },
  });
}

function toRow(row: Row, items: Awaited<ReturnType<typeof culled>>) {
  const own = items.filter((i) => i.kandangId === row.kandangId && i.tanggal.getTime() === row.tanggal.getTime());
  return {
    id: row.id,
    tanggal: isoDate(row.tanggal),
    kandangId: row.kandangId,
    kandang: row.kandang.nama,
    umurAyam: row.umurAyam,
    jumlah: own.reduce((sum, i) => sum + i.ayamAfkir, 0),
    pic: userName(row.userPic),
    customer: row.customer?.nama ?? null,
    hargaJual: row.hargaJual === null ? null : Number(row.hargaJual),
    penyebabAfkir: row.penyebabAfkir,
    items: own.map((i) => ({ flock: i.flock.nama, pipa: i.pipa.nama, jumlah: i.ayamAfkir })),
  };
}

async function findDetail(id: number) {
  const row = await prisma.ayamAfkir.findUniqueOrThrow({ where: { id }, include });
  return toRow(row, await culled([row]));
}

export const ayamAfkirRouter = Router();

ayamAfkirRouter.get("/", requirePermission("populasi.read"), async (req, res) => {
  const query = populasiFilterSchema.parse(req.query);
  const { search, kandangId, dateStart, dateEnd } = query;
  const where: Prisma.AyamAfkirWhereInput = {
    kandangId,
    tanggal: { gte: dateStart ? new Date(dateStart) : undefined, lte: dateEnd ? new Date(dateEnd) : undefined },
    ...(search && {
      OR: [
        { kandang: { nama: { contains: search } } },
        { userPic: { name: { contains: search } } },
        { customer: { nama: { contains: search } } },
      ],
    }),
  };
  const [rows, filtered, total] = await Promise.all([
    prisma.ayamAfkir.findMany({ where, include, orderBy: [{ tanggal: "desc" }, { id: "desc" }], ...toPageArgs(query) }),
    prisma.ayamAfkir.count({ where }),
    prisma.ayamAfkir.count(),
  ]);
  const items = await culled(rows);
  res.json(toListResponse(rows.map((r) => toRow(r, items)), filtered, query, { total }));
});

ayamAfkirRouter.get("/:id", requirePermission("populasi.read"), async (req, res) => {
  res.json(await findDetail(idParamSchema.parse(req.params).id));
});

// Records come from the population menu; here only the sale and the cause are filled in.
ayamAfkirRouter.put("/:id", requirePermission("populasi.update"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const { customer, ...data } = afkirInputSchema.parse(req.body);
  const auth = (await authenticate(req, res))!;
  const customerId = customer
    ? (await prisma.customerAyamAfkir.upsert({ where: { nama: customer }, create: { nama: customer }, update: {} })).id
    : null;
  await prisma.ayamAfkir.update({ where: { id }, data: { ...data, customerId, userPicId: auth.user.id } });
  res.json(await findDetail(id));
});
