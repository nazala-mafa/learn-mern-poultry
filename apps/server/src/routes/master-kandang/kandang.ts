import { requirePermission } from "../../middlewares/auth.js";
import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { generateFlocks } from "../../lib/generate-flocks.js";
import { deleteKandang, kandangDeleteImpact } from "../../lib/delete-kandang.js";
import { toListResponse, toPageArgs } from "../../lib/list.js";
import { strainsById } from "../../lib/spms-strains.js";
import {
  createKandangSchema,
  flockInputSchema,
  flockParamSchema,
  idParamSchema,
  kandangListQuerySchema,
  pipaInputSchema,
  pipaParamSchema,
  updateKandangSchema,
} from "../../schemas/master-kandang/kandang.js";

const include = {
  users: { select: { user: { select: { id: true, name: true, email: true } } } },
  flocks: { orderBy: { id: "asc" }, include: { pipas: { select: { kapasitas: true } } } },
} as const;

const findKandang = (id: number) => prisma.kandang.findUniqueOrThrow({ where: { id }, include });

type Strains = Awaited<ReturnType<typeof strainsById>>;

const toKandangDto = (
  { id, nama, strainId, users, flocks }: Awaited<ReturnType<typeof findKandang>>,
  strains: Strains,
) => ({
  id,
  nama,
  strain: { id: strainId, name: strains.get(strainId)?.name ?? "—" },
  users: users.map((u) => u.user),
  kapasitas: flocks.flatMap((f) => f.pipas).reduce((sum, p) => sum + p.kapasitas, 0),
});

const toKandangDetailDto = async (kandang: Awaited<ReturnType<typeof findKandang>>) => ({
  ...toKandangDto(kandang, await strainsById()),
  flocks: kandang.flocks.map(({ id, nama }) => ({ id, nama })),
});

const toUserLinks = (userIds: number[]) => [...new Set(userIds)].map((userId) => ({ userId }));

/** Rejects unknown ids with a 400 instead of a foreign key error. */
async function checkReferences(strainId: number, userIds: number[], currentStrainId?: number) {
  const [strains, users] = await Promise.all([
    strainsById(),
    prisma.user.count({ where: { id: { in: userIds } } }),
  ]);
  const strain = strains.get(strainId);
  const message = !strain || (strain.deleted && strainId !== currentStrainId) ? "Strain not found" : users !== new Set(userIds).size ? "User not found" : null;
  if (message) throw Object.assign(new Error(message), { status: 400 });
}

export const kandangRouter = Router();

// List. Sorted and paged in memory because `kapasitas` is computed from the pipa.
kandangRouter.get("/", requirePermission("kandang.read", "treatment.read", "pakan.read", "telur.read"), async (req, res) => {
  const query = kandangListQuerySchema.parse(req.query);
  const { search, strainId, sort, order } = query;
  const [rows, total, strains] = await Promise.all([
    prisma.kandang.findMany({
      where: { ...(search && { nama: { contains: search } }), strainId },
      include,
      orderBy: { id: "asc" },
    }),
    prisma.kandang.count(),
    strainsById(),
  ]);

  const kandangs = rows.map((row) => toKandangDto(row, strains));
  if (sort) {
    const direction = order === "desc" ? -1 : 1;
    kandangs.sort((a, b) => {
      const compared =
        sort === "kapasitas"
          ? a.kapasitas - b.kapasitas
          : sort === "strain"
            ? a.strain.name.localeCompare(b.strain.name)
            : a[sort].localeCompare(b[sort], undefined, { numeric: true });
      return (compared || a.id - b.id) * direction;
    });
  }

  const { skip = 0, take } = toPageArgs(query);
  const page = kandangs.slice(skip, take === undefined ? undefined : skip + take);
  res.json(toListResponse(page, kandangs.length, query, { total }));
});

// Create, optionally with generated flocks and pipa (one nested write, so all or nothing)
kandangRouter.post("/", requirePermission("kandang.create"), async (req, res) => {
  const { userIds, generateFlock, ...data } = createKandangSchema.parse(req.body);
  await checkReferences(data.strainId, userIds);
  const kandang = await prisma.kandang.create({
    data: {
      ...data,
      users: { create: toUserLinks(userIds) },
      flocks: {
        create: generateFlock
          ? generateFlocks(generateFlock).map(({ nama, pipas }) => ({ nama, pipas: { create: pipas } }))
          : [],
      },
    },
    include,
  });
  res.status(201).json(await toKandangDetailDto(kandang));
});

kandangRouter.get("/:id", requirePermission("kandang.read"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  res.json(await toKandangDetailDto(await findKandang(id)));
});

kandangRouter.patch("/:id", requirePermission("kandang.update"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const { userIds, ...data } = updateKandangSchema.parse(req.body);
  const current = await prisma.kandang.findUniqueOrThrow({ where: { id }, select: { strainId: true } });
  await checkReferences(data.strainId, userIds, current.strainId);
  const kandang = await prisma.kandang.update({
    where: { id },
    data: { ...data, users: { deleteMany: {}, create: toUserLinks(userIds) } },
    include,
  });
  res.json(await toKandangDetailDto(kandang));
});

// Delete, with every record of the kandang. The impact is what the confirmation shows.
kandangRouter.get("/:id/delete-impact", requirePermission("kandang.delete"), async (req, res) => {
  res.json(await kandangDeleteImpact(idParamSchema.parse(req.params).id));
});

kandangRouter.delete("/:id", requirePermission("kandang.delete"), async (req, res) => {
  await deleteKandang(idParamSchema.parse(req.params).id);
  res.status(204).end();
});

// Flocks. Every `where` includes the parent ids so a child of another kandang is a 404.
kandangRouter.post("/:id/flocks", requirePermission("kandang.update"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const data = flockInputSchema.parse(req.body);
  await prisma.kandang.update({ where: { id }, data: { flocks: { create: data } } });
  res.status(201).end();
});

kandangRouter.get("/:id/flocks/:flockId", requirePermission("kandang.read"), async (req, res) => {
  const { id, flockId } = flockParamSchema.parse(req.params);
  const { nama, pipas } = await prisma.flock.findUniqueOrThrow({
    where: { id: flockId, kandangId: id },
    include: { pipas: { orderBy: { id: "asc" }, select: { id: true, nama: true, kapasitas: true } } },
  });
  res.json({ id: flockId, nama, pipas, kandang: toKandangDto(await findKandang(id), await strainsById()) });
});

kandangRouter.patch("/:id/flocks/:flockId", requirePermission("kandang.update"), async (req, res) => {
  const { id, flockId } = flockParamSchema.parse(req.params);
  const data = flockInputSchema.parse(req.body);
  await prisma.flock.update({ where: { id: flockId, kandangId: id }, data });
  res.status(204).end();
});

// Pipa
kandangRouter.post("/:id/flocks/:flockId/pipas", requirePermission("kandang.update"), async (req, res) => {
  const { id, flockId } = flockParamSchema.parse(req.params);
  const data = pipaInputSchema.parse(req.body);
  await prisma.flock.update({ where: { id: flockId, kandangId: id }, data: { pipas: { create: data } } });
  res.status(201).end();
});

kandangRouter.patch("/:id/flocks/:flockId/pipas/:pipaId", requirePermission("kandang.update"), async (req, res) => {
  const { id, flockId, pipaId } = pipaParamSchema.parse(req.params);
  const data = pipaInputSchema.parse(req.body);
  await prisma.pipa.update({ where: { id: pipaId, flockId, flock: { kandangId: id } }, data });
  res.status(204).end();
});

kandangRouter.delete("/:id/flocks/:flockId/pipas/:pipaId", requirePermission("kandang.delete"), async (req, res) => {
  const { id, flockId, pipaId } = pipaParamSchema.parse(req.params);
  await prisma.pipa.delete({ where: { id: pipaId, flockId, flock: { kandangId: id } } });
  res.status(204).end();
});
