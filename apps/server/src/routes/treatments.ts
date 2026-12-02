import { requirePermission } from "../middlewares/auth.js";
import { Router } from "express";
import { toListResponse, toPageArgs } from "../lib/list.js";
import { prisma } from "../lib/prisma.js";
import {
  treatmentIdParamSchema,
  treatmentInputSchema,
  treatmentListQuerySchema,
  treatmentMonthParamSchema,
  treatmentStatusSchema,
} from "../schemas/treatment.js";

const include = {
  treatment: { select: { kandangId: true, tanggal: true } },
  jenis: { select: { nama: true, warna: true } },
  metode: { select: { nama: true } },
  flocks: { select: { flockId: true } },
} as const;

const findJadwal = (id: number) => prisma.treatmentJadwal.findUniqueOrThrow({ where: { id }, include });

/** `TIME` columns arrive as a Date on 1970-01-01 UTC. */
const toTime = (value: Date) => value.toISOString().slice(11, 16);
const fromTime = (value: string) => new Date(`1970-01-01T${value}:00Z`);

const toDto = (row: Awaited<ReturnType<typeof findJadwal>>) => ({
  id: row.id,
  kandangId: row.treatment.kandangId,
  tanggal: row.treatment.tanggal.toISOString().slice(0, 10),
  waktu: toTime(row.waktu),
  jenisId: row.jenisTreatmentId,
  jenis: row.jenis.nama,
  jenisWarna: row.jenis.warna,
  metodeId: row.metodeTreatmentId,
  metode: row.metode.nama,
  merkOvk: row.merkOvk,
  area: row.area,
  dosis: row.dosis,
  flockIds: row.flocks.map((f) => f.flockId),
  executedAt: row.executedAt && toTime(row.executedAt),
});

type Input = ReturnType<typeof treatmentInputSchema.parse>;

/** Rejects unknown ids, and flocks of another kandang, with a 400 instead of a database error. */
async function checkReferences({ kandangId, jenisId, metodeId, flockIds }: Input) {
  const [kandang, jenis, metode, flocks] = await Promise.all([
    prisma.kandang.count({ where: { id: kandangId } }),
    prisma.jenisTreatment.count({ where: { id: jenisId } }),
    prisma.metodeTreatment.count({ where: { id: metodeId } }),
    prisma.flock.count({ where: { id: { in: flockIds }, kandangId } }),
  ]);
  const message = !kandang
    ? "Kandang not found"
    : !jenis
      ? "Jenis treatment not found"
      : !metode
        ? "Metode treatment not found"
        : flocks !== new Set(flockIds).size
          ? "Flock not found in this kandang"
          : null;
  if (message) throw Object.assign(new Error(message), { status: 400 });
}

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** The header of a kandang and date, created on first use. */
async function headerId(tx: Tx, { kandangId, tanggal }: Input) {
  const where = { kandangId, tanggal: new Date(tanggal) };
  const header = (await tx.treatment.findFirst({ where, orderBy: { id: "asc" } })) ?? (await tx.treatment.create({ data: where }));
  return header.id;
}

/** Drops a header once its last task has moved away or been deleted. */
const removeIfEmpty = (tx: Tx, id: number) => tx.treatment.deleteMany({ where: { id, jadwal: { none: {} } } });

const toJadwalData = ({ jenisId, metodeId, merkOvk, area, dosis, waktu }: Input) => ({
  jenisTreatmentId: jenisId,
  metodeTreatmentId: metodeId,
  merkOvk,
  area,
  dosis,
  waktu: fromTime(waktu),
});

export const treatmentsRouter = Router();

// One row per kandang and month. Grouped in memory: Prisma cannot group by the month of a date.
treatmentsRouter.get("/", requirePermission("treatment.read"), async (req, res) => {
  const query = treatmentListQuerySchema.parse(req.query);
  const { search, kandangId, sort, order } = query;
  const rows = await prisma.treatmentJadwal.findMany({
    select: { executedAt: true, treatment: { select: { kandangId: true, tanggal: true, kandang: { select: { nama: true } } } } },
  });

  const groups = new Map<string, { kandangId: number; kandang: string; bulan: string; total: number; selesai: number }>();
  for (const { executedAt, treatment: row } of rows) {
    const bulan = row.tanggal.toISOString().slice(0, 7);
    const key = `${row.kandangId}:${bulan}`;
    const group = groups.get(key) ?? { kandangId: row.kandangId, kandang: row.kandang.nama, bulan, total: 0, selesai: 0 };
    group.total += 1;
    if (executedAt) group.selesai += 1;
    groups.set(key, group);
  }

  const needle = search?.toLowerCase();
  const matches = [...groups.values()].filter(
    (g) => (!kandangId || g.kandangId === kandangId) && (!needle || g.kandang.toLowerCase().includes(needle)),
  );
  const direction = sort && order === "asc" ? 1 : -1;
  matches.sort((a, b) => {
    const compared =
      sort === "kandang"
        ? a.kandang.localeCompare(b.kandang, undefined, { numeric: true })
        : sort === "total"
          ? a.total - b.total
          : a.bulan.localeCompare(b.bulan);
    return compared * direction || b.bulan.localeCompare(a.bulan) || a.kandangId - b.kandangId;
  });

  const { skip = 0, take } = toPageArgs(query);
  const page = matches.slice(skip, take === undefined ? undefined : skip + take);
  res.json(toListResponse(page, matches.length, query, { total: groups.size }));
});

treatmentsRouter.get("/calendar/:kandangId/:bulan", requirePermission("treatment.read"), async (req, res) => {
  const { kandangId, bulan } = treatmentMonthParamSchema.parse(req.params);
  const start = new Date(`${bulan}-01T00:00:00Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);

  const [{ flocks, ...kandang }, items] = await Promise.all([
    prisma.kandang.findUniqueOrThrow({
      where: { id: kandangId },
      select: { id: true, nama: true, flocks: { orderBy: { id: "asc" }, select: { id: true, nama: true } } },
    }),
    prisma.treatmentJadwal.findMany({
      where: { treatment: { kandangId, tanggal: { gte: start, lt: end } } },
      include,
      orderBy: [{ treatment: { tanggal: "asc" } }, { waktu: "asc" }, { id: "asc" }],
    }),
  ]);
  res.json({ kandang, bulan, flocks, items: items.map(toDto) });
});

treatmentsRouter.post("/", requirePermission("treatment.create"), async (req, res) => {
  const input = treatmentInputSchema.parse(req.body);
  await checkReferences(input);
  const row = await prisma.$transaction(async (tx) =>
    tx.treatmentJadwal.create({
      data: {
        ...toJadwalData(input),
        treatmentId: await headerId(tx, input),
        flocks: { create: [...new Set(input.flockIds)].map((flockId) => ({ flockId })) },
      },
      include,
    }),
  );
  res.status(201).json(toDto(row));
});

treatmentsRouter.patch("/:id", requirePermission("treatment.update"), async (req, res) => {
  const { id } = treatmentIdParamSchema.parse(req.params);
  const input = treatmentInputSchema.parse(req.body);
  await checkReferences(input);
  const row = await prisma.$transaction(async (tx) => {
    const current = await tx.treatmentJadwal.findUniqueOrThrow({ where: { id }, include: { flocks: true } });
    const treatmentId = await headerId(tx, input);
    const wanted = new Set(input.flockIds);
    const kept = new Set(current.flocks.map((f) => f.flockId));
    const updated = await tx.treatmentJadwal.update({
      where: { id },
      data: {
        ...toJadwalData(input),
        treatmentId,
        // Kept flocks are left alone so their execution data survives an edit.
        flocks: {
          deleteMany: { flockId: { notIn: [...wanted] } },
          create: [...wanted]
            .filter((flockId) => !kept.has(flockId))
            .map((flockId) => ({ flockId, executedAt: current.executedAt, executedById: current.executedById })),
        },
      },
      include,
    });
    if (treatmentId !== current.treatmentId) await removeIfEmpty(tx, current.treatmentId);
    return updated;
  });
  res.json(toDto(row));
});

treatmentsRouter.patch("/:id/status", requirePermission("treatment.update"), async (req, res) => {
  const { id } = treatmentIdParamSchema.parse(req.params);
  const { selesai } = treatmentStatusSchema.parse(req.body);
  // SPMS keeps only the time of day, in the farm's (server's) timezone.
  const now = new Date();
  const executedAt = selesai ? new Date(Date.UTC(1970, 0, 1, now.getHours(), now.getMinutes(), now.getSeconds())) : null;
  const row = await prisma.treatmentJadwal.update({
    where: { id },
    data: {
      executedAt,
      flocks: { updateMany: { where: {}, data: { executedAt } } },
      ...(selesai && { cancelledAt: null, cancelledById: null, alasanBatal: null }),
    },
    include,
  });
  res.json(toDto(row));
});

treatmentsRouter.delete("/:id", requirePermission("treatment.delete"), async (req, res) => {
  const { id } = treatmentIdParamSchema.parse(req.params);
  await prisma.$transaction(async (tx) => {
    const { treatmentId } = await tx.treatmentJadwal.delete({ where: { id } });
    await removeIfEmpty(tx, treatmentId);
  });
  res.status(204).end();
});
