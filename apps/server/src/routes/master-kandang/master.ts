import { requirePermission } from "../../middlewares/auth.js";
import { Router } from "express";
import { toListResponse, toPageArgs } from "../../lib/list.js";
import { prisma } from "../../lib/prisma.js";
import {
  customerInputSchema,
  customerListQuerySchema,
  jenisTreatmentInputSchema,
  masterIdParamSchema,
  masterInputSchema,
  masterListQuerySchema,
} from "../../schemas/master-kandang/master.js";

/** The calls shared by the simple master tables; their Prisma delegates all satisfy it. */
type NameDelegate = {
  findMany(args: object): Promise<unknown[]>;
  count(args?: object): Promise<number>;
  create(args: { data: object }): Promise<unknown>;
  update(args: { where: { id: number }; data: object }): Promise<unknown>;
  delete(args: { where: { id: number } }): Promise<unknown>;
};

/** CRUD router for a master table that is identified by its name. */
const nameRouter = (
  model: NameDelegate,
  /** Feature whose forms list this table, so it can read it without `master.read`. */
  usedBy: "pakan.read" | "treatment.read",
  inputSchema: { parse(body: unknown): object } = masterInputSchema,
) => {
  const router = Router();

  router.get("/", requirePermission("master.read", usedBy), async (req, res) => {
    const query = masterListQuerySchema.parse(req.query);
    const where = query.search ? { nama: { contains: query.search } } : {};
    const [rows, filtered, total] = await Promise.all([
      model.findMany({ where, orderBy: [{ [query.sort]: query.order }, { id: "asc" }], ...toPageArgs(query) }),
      model.count({ where }),
      model.count(),
    ]);
    res.json(toListResponse(rows, filtered, query, { total }));
  });

  router.post("/", requirePermission("master.create"), async (req, res) => {
    res.status(201).json(await model.create({ data: inputSchema.parse(req.body) }));
  });

  router.patch("/:id", requirePermission("master.update"), async (req, res) => {
    const { id } = masterIdParamSchema.parse(req.params);
    res.json(await model.update({ where: { id }, data: inputSchema.parse(req.body) }));
  });

  router.delete("/:id", requirePermission("master.delete"), async (req, res) => {
    const { id } = masterIdParamSchema.parse(req.params);
    await model.delete({ where: { id } });
    res.status(204).end();
  });

  return router;
};

export const jenisPakanRouter = nameRouter(prisma.jenisPakan as unknown as NameDelegate, "pakan.read");
export const jenisTreatmentRouter = nameRouter(prisma.jenisTreatment as unknown as NameDelegate, "treatment.read", jenisTreatmentInputSchema);
export const metodeTreatmentRouter = nameRouter(prisma.metodeTreatment as unknown as NameDelegate, "treatment.read");

export const customerAyamAfkirRouter = Router();

customerAyamAfkirRouter.get("/", requirePermission("master.read"), async (req, res) => {
  const query = customerListQuerySchema.parse(req.query);
  const { search, aktif, sort, order } = query;
  const where = {
    ...(search && {
      OR: [{ nama: { contains: search } }, { telepon: { contains: search } }, { alamat: { contains: search } }],
    }),
    ...(aktif && { aktif: aktif === "true" }),
  };
  const [rows, filtered, total, totalAktif] = await Promise.all([
    prisma.customerAyamAfkir.findMany({ where, orderBy: [{ [sort]: order }, { id: "asc" }], ...toPageArgs(query) }),
    prisma.customerAyamAfkir.count({ where }),
    prisma.customerAyamAfkir.count(),
    prisma.customerAyamAfkir.count({ where: { aktif: true } }),
  ]);
  res.json(toListResponse(rows, filtered, query, { total, aktif: totalAktif }));
});

customerAyamAfkirRouter.post("/", requirePermission("master.create"), async (req, res) => {
  const data = customerInputSchema.parse(req.body);
  res.status(201).json(await prisma.customerAyamAfkir.create({ data }));
});

customerAyamAfkirRouter.patch("/:id", requirePermission("master.update"), async (req, res) => {
  const { id } = masterIdParamSchema.parse(req.params);
  const data = customerInputSchema.partial().parse(req.body);
  res.json(await prisma.customerAyamAfkir.update({ where: { id }, data }));
});

customerAyamAfkirRouter.delete("/:id", requirePermission("master.delete"), async (req, res) => {
  const { id } = masterIdParamSchema.parse(req.params);
  await prisma.customerAyamAfkir.delete({ where: { id } });
  res.status(204).end();
});
