import { Router } from "express";
import { Prisma } from "../../generated/prisma/client.js";
import { toListResponse, toPageArgs } from "../../lib/list.js";
import { fail, isoDate, syncDay, transaction, umurAyam, userName, userSelect } from "../../lib/populasi.js";
import { prisma } from "../../lib/prisma.js";
import { authenticate, requirePermission } from "../../middlewares/auth.js";
import { idParamSchema, pengadaanCreateSchema, pengadaanUpdateSchema, populasiFilterSchema } from "../../schemas/populasi.js";

const include = {
  kandang: { select: { nama: true } },
  userCreator: userSelect,
  distribusi: { include: { flock: true, pipa: true }, orderBy: { pipaId: "asc" } },
  berkas: { orderBy: { id: "asc" } },
} satisfies Prisma.PengadaanAyamInclude;

type Row = Prisma.PengadaanAyamGetPayload<{ include: typeof include }>;

const toRow = (r: Row) => ({
  id: r.id,
  tanggal: isoDate(r.tanggal),
  kandangId: r.kandangId,
  kandang: r.kandang.nama,
  pencatat: userName(r.userCreator),
  umurAyam: r.umurAyam,
  penyesuaianHari: r.penyesuaianHari,
  kondisiAyam: r.kondisiAyam,
  catatan: r.catatan,
  jumlahDatang: r.jumlahDatang,
  jumlahMati: r.jumlahMati,
  jumlahSakit: r.jumlahSakit,
  jumlahMasuk: r.distribusi.reduce((sum, d) => sum + d.jumlahAyam, 0),
});

/** Pipa of a kandang with records after `tanggal`: their distribution can no longer change. */
async function lockedPipas(kandangId: number, tanggal: Date) {
  const rows = await prisma.populasiAyam.findMany({
    where: { kandangId, tanggal: { gt: tanggal } },
    distinct: ["pipaId"],
    select: { pipaId: true },
  });
  return new Set(rows.map((r) => r.pipaId));
}

async function findDetail(id: number) {
  const row = await prisma.pengadaanAyam.findUniqueOrThrow({ where: { id }, include });
  const [locked, pipas] = await Promise.all([
    lockedPipas(row.kandangId, row.tanggal),
    prisma.pipa.findMany({ where: { flock: { kandangId: row.kandangId } }, include: { flock: true }, orderBy: [{ flockId: "asc" }, { id: "asc" }] }),
  ]);
  return {
    ...toRow(row),
    distribusi: row.distribusi.map((d) => ({
      pipaId: d.pipaId,
      pipa: d.pipa.nama,
      flock: d.flock.nama,
      jumlahAyam: d.jumlahAyam,
      locked: locked.has(d.pipaId),
    })),
    pipas: pipas.map((p) => ({ id: p.id, nama: p.nama, flock: p.flock.nama, kapasitas: p.kapasitas, locked: locked.has(p.id) })),
    berkas: row.berkas.map((b) => ({ jenis: b.jenis, nama: b.nama, uri: b.uri })),
  };
}

export const pengadaanRouter = Router();

pengadaanRouter.get("/", requirePermission("populasi.read"), async (req, res) => {
  const query = populasiFilterSchema.parse(req.query);
  const { search, kandangId, dateStart, dateEnd } = query;
  const where: Prisma.PengadaanAyamWhereInput = {
    kandangId,
    tanggal: { gte: dateStart ? new Date(dateStart) : undefined, lte: dateEnd ? new Date(dateEnd) : undefined },
    ...(search && { OR: [{ kandang: { nama: { contains: search } } }, { userCreator: { name: { contains: search } } }] }),
  };
  const [rows, filtered, total] = await Promise.all([
    prisma.pengadaanAyam.findMany({ where, include, orderBy: [{ tanggal: "desc" }, { id: "desc" }], ...toPageArgs(query) }),
    prisma.pengadaanAyam.count({ where }),
    prisma.pengadaanAyam.count(),
  ]);
  res.json(toListResponse(rows.map(toRow), filtered, query, { total }));
});

pengadaanRouter.get("/:id", requirePermission("populasi.read"), async (req, res) => {
  res.json(await findDetail(idParamSchema.parse(req.params).id));
});

pengadaanRouter.post("/", requirePermission("populasi.create"), async (req, res) => {
  const { tanggal, ...data } = pengadaanCreateSchema.parse(req.body);
  const auth = (await authenticate(req, res))!;
  const day = { kandangId: data.kandangId, tanggal: new Date(tanggal) };
  if (!(await prisma.kandang.count({ where: { id: data.kandangId } }))) throw fail("Kandang not found");
  if (await prisma.pengadaanAyam.count({ where: day })) throw fail("Pengadaan untuk tanggal dan kandang ini sudah ada", 409);
  const { id } = await prisma.pengadaanAyam.create({ data: { ...data, tanggal: day.tanggal, userCreatorId: auth.user.id } });
  res.status(201).json(await findDetail(id));
});

// Condition, note, distribution per pipa and files. The arrival figures are fixed once created.
pengadaanRouter.put("/:id", requirePermission("populasi.update"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const { kondisiAyam, catatan, distribusi, berkas } = pengadaanUpdateSchema.parse(req.body);
  const auth = (await authenticate(req, res))!;
  const current = await prisma.pengadaanAyam.findUniqueOrThrow({ where: { id }, include: { distribusi: true } });
  const { kandangId, tanggal } = current;

  if (distribusi.reduce((sum, d) => sum + d.jumlahAyam, 0) > current.jumlahDatang) throw fail("Ayam masuk kandang melebihi ayam datang");
  const pipas = new Map((await prisma.pipa.findMany({ where: { flock: { kandangId } } })).map((p) => [p.id, p]));
  const locked = await lockedPipas(kandangId, tanggal);
  const old = new Map(current.distribusi.map((d) => [d.pipaId, d]));
  const next = new Map(distribusi.map((d) => [d.pipaId, d.jumlahAyam]));
  for (const [pipaId, jumlah] of next) {
    const pipa = pipas.get(pipaId);
    if (!pipa) throw fail("Pipa not found in this kandang");
    if (jumlah > pipa.kapasitas) throw fail(`Jumlah ayam melebihi kapasitas ${pipa.nama} (${pipa.kapasitas})`);
  }
  const changed = [...new Set([...old.keys(), ...next.keys()])].filter((p) => old.get(p)?.jumlahAyam !== next.get(p));
  if (changed.some((p) => locked.has(p))) throw fail("Pipa yang sudah punya catatan populasi tidak bisa diubah", 409);
  const umur = current.umurAyam;

  await transaction(async (tx) => {
    for (const pipaId of changed) {
      const jumlah = next.get(pipaId);
      const existing = await tx.populasiAyam.findUnique({
        where: { pipaId_tanggal: { pipaId, tanggal } },
        include: { pindah: true },
      });
      if (jumlah === undefined) {
        if (existing) await tx.populasiAyam.delete({ where: { id: existing.id } });
        await tx.pengadaanAyamDistribusi.delete({ where: { id: old.get(pipaId)!.id } });
        continue;
      }
      const flockId = pipas.get(pipaId)!.flockId;
      const { id: distribusiId } = await tx.pengadaanAyamDistribusi.upsert({
        where: { pengadaanAyamId_pipaId: { pengadaanAyamId: id, pipaId } },
        create: { pengadaanAyamId: id, flockId, pipaId, jumlahAyam: jumlah },
        update: { jumlahAyam: jumlah },
      });
      // Changes already recorded for that day stay applied on top of the new amount.
      const moved = await tx.ayamPindah.aggregate({
        where: { tujuanPipaId: pipaId, populasiAyam: { tanggal } },
        _sum: { jumlah: true },
      });
      const sehat = existing
        ? jumlah - existing.ayamMati - existing.ayamAfkir - existing.masukKarantina + existing.keluarKarantina +
          (moved._sum.jumlah ?? 0) - existing.pindah.reduce((sum, p) => sum + p.jumlah, 0)
        : jumlah;
      if (sehat < 0) throw fail("Jumlah masuk lebih kecil dari perubahan yang sudah dicatat hari itu");
      const row = { pengadaanDistribusiId: distribusiId, ayamSehat: sehat };
      await tx.populasiAyam.upsert({
        where: { pipaId_tanggal: { pipaId, tanggal } },
        create: { ...row, kandangId, flockId, pipaId, tanggal, umurAyam: umur, userCreatorId: auth.user.id },
        update: row,
      });
    }
    await tx.pengadaanAyam.update({
      where: { id },
      data: { kondisiAyam, catatan, berkas: { deleteMany: {}, create: berkas } },
    });
    await syncDay(tx, kandangId, tanggal, auth.user.id);
  });
  res.json(await findDetail(id));
});

pengadaanRouter.delete("/:id", requirePermission("populasi.delete"), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const { kandangId, tanggal } = await prisma.pengadaanAyam.findUniqueOrThrow({ where: { id } });
  if (await prisma.populasiAyam.count({ where: { kandangId, tanggal } })) {
    throw fail("Sudah ada populasi pada pengadaan ini. Hapus distribusinya dulu.", 409);
  }
  await prisma.pengadaanAyam.delete({ where: { id } });
  res.status(204).end();
});
