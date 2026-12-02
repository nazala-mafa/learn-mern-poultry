import { Router } from "express";
import { env } from "../../config/env.js";
import { Prisma } from "../../generated/prisma/client.js";
import { toListResponse, toPageArgs } from "../../lib/list.js";
import { fail, isoDate, populasiDay, syncDay, transaction } from "../../lib/populasi.js";
import { prisma } from "../../lib/prisma.js";
import { authenticate, requirePermission } from "../../middlewares/auth.js";
import { dayParamSchema, populasiFilterSchema, populasiInputSchema } from "../../schemas/populasi.js";

const metricTable = Prisma.raw(`\`${env.SPMS_DATABASE_NAME}\`.strain_standart_metric`);

type Query = ReturnType<typeof populasiFilterSchema.parse>;

/** Totals per kandang and day, oldest first. */
async function days(kandangId?: number) {
  const [groups, kandangs] = await Promise.all([
    prisma.populasiAyam.groupBy({
      by: ["kandangId", "tanggal"],
      where: { kandangId },
      _sum: { ayamSehat: true, ayamMati: true, ayamAfkir: true, masukKarantina: true, keluarKarantina: true },
      _max: { umurAyam: true },
      orderBy: [{ tanggal: "asc" }, { kandangId: "asc" }],
    }),
    prisma.kandang.findMany(),
  ]);
  const byId = new Map(kandangs.map((k) => [k.id, k]));
  return groups.map((g) => ({
    kandangId: g.kandangId,
    kandang: byId.get(g.kandangId)!.nama,
    strainId: byId.get(g.kandangId)!.strainId,
    tanggal: isoDate(g.tanggal),
    umurAyam: g._max.umurAyam ?? 0,
    sehat: g._sum.ayamSehat ?? 0,
    mati: g._sum.ayamMati ?? 0,
    afkir: g._sum.ayamAfkir ?? 0,
    masukKarantina: g._sum.masukKarantina ?? 0,
    keluarKarantina: g._sum.keluarKarantina ?? 0,
  }));
}

/** Date range, and search on the kandang name. */
const matches = ({ dateStart, dateEnd, search }: Query) => (r: { tanggal: string; kandang: string }) =>
  (!dateStart || r.tanggal >= dateStart) &&
  (!dateEnd || r.tanggal <= dateEnd) &&
  (!search || r.kandang.toLowerCase().includes(search.toLowerCase()));

const respond = <T>(rows: T[], query: Query) => {
  const { skip = 0, take = rows.length } = toPageArgs(query);
  return toListResponse(rows.slice(skip, skip + take), rows.length, query, { total: rows.length });
};

export const populasiRouter = Router();

populasiRouter.get("/", requirePermission("populasi.read"), async (req, res) => {
  const query = populasiFilterSchema.parse(req.query);
  const all = await days(query.kandangId);
  // Newest day of each kandang: the only one that can be edited or deleted.
  const latest = new Map(all.map((r) => [r.kandangId, r.tanggal]));
  const rows = all
    .filter(matches(query))
    .reverse()
    .map(({ strainId, ...r }) => ({ ...r, editable: latest.get(r.kandangId) === r.tanggal }));
  res.json(respond(rows, query));
});

// Daily recap with running totals of deaths and culls, against the strain standard.
populasiRouter.get("/rekap", requirePermission("populasi.read"), async (req, res) => {
  const query = populasiFilterSchema.parse(req.query);
  const [all, metrics] = await Promise.all([
    days(query.kandangId),
    prisma.$queryRaw<{ strain_id: bigint; umur: number; mortalitas_mean: number | null }[]>`
      SELECT strain_id, umur, mortalitas_mean FROM ${metricTable}`,
  ]);
  const standard = new Map(metrics.map((m) => [`${m.strain_id}:${m.umur}`, m.mortalitas_mean]));
  const running = new Map<number, { mati: number; afkir: number }>();
  const rows = all.map(({ strainId, ...r }) => {
    const total = running.get(r.kandangId) ?? { mati: 0, afkir: 0 };
    const akumulasiMati = total.mati + r.mati;
    const akumulasiAfkir = total.afkir + r.afkir;
    running.set(r.kandangId, { mati: akumulasiMati, afkir: akumulasiAfkir });
    // Same denominator as SPMS: the healthy birds of that day.
    const percent = (n: number) => (r.sehat ? (n * 100) / r.sehat : null);
    return {
      ...r,
      akumulasiMati,
      persenMati: percent(akumulasiMati),
      akumulasiAfkir,
      persenAfkir: percent(akumulasiAfkir),
      akumulasiMatiAfkir: akumulasiMati + akumulasiAfkir,
      persenMatiAfkir: percent(akumulasiMati + akumulasiAfkir),
      standarMatiAfkir: standard.get(`${strainId}:${r.umurAyam}`) ?? null,
    };
  });
  res.json(respond(rows.filter(matches(query)), query));
});

populasiRouter.get("/:kandangId/:tanggal", requirePermission("populasi.read"), async (req, res) => {
  const { kandangId, tanggal } = dayParamSchema.parse(req.params);
  res.json(await populasiDay(prisma, kandangId, new Date(tanggal)));
});

/** Creates (`POST`) or edits (`PUT`) the records of one kandang and day. */
const save = (mode: "create" | "update") =>
  [
    requirePermission(mode === "create" ? "populasi.create" : "populasi.update"),
    async (req: Parameters<typeof authenticate>[0], res: Parameters<typeof authenticate>[1]) => {
      const { kandangId, tanggal } = dayParamSchema.parse(req.params);
      const { items } = populasiInputSchema.parse(req.body);
      const auth = (await authenticate(req, res))!;
      const date = new Date(tanggal);

      await transaction(async (tx) => {
        const day = await populasiDay(tx, kandangId, date);
        if (!day.editable) throw fail("Sudah ada catatan populasi yang lebih baru", 409);
        if (mode === "create" && day.exists) throw fail("Populasi tanggal ini sudah dicatat", 409);
        if (mode === "update" && !day.exists) throw fail("Record not found", 404);
        if (day.umurAyam === null) throw fail("Belum ada pengadaan ayam untuk kandang ini");

        const current = new Map(day.items.map((i) => [i.pipaId, i]));
        const input = new Map(items.map((i) => [i.pipaId, i]));
        if (items.some((i) => !current.has(i.pipaId) || (i.pindah && !current.has(i.pindah.tujuanPipaId)))) {
          throw fail("Pipa not found in this kandang");
        }
        if (items.some((i) => i.pindah?.tujuanPipaId === i.pipaId)) throw fail("Pipa tujuan harus berbeda");
        const keluar = items.reduce((sum, i) => sum + i.keluarKarantina, 0);
        if (keluar > day.karantinaSebelum) throw fail("Ayam keluar karantina melebihi ayam yang dikarantina");

        for (const before of day.items) {
          const item = input.get(before.pipaId);
          const change = item ?? before;
          const masukPindah = items.reduce((sum, i) => sum + (i.pindah?.tujuanPipaId === before.pipaId ? i.pindah.jumlah : 0), 0);
          const ayamSehat =
            before.sehatSebelum - change.ayamMati - change.ayamAfkir - change.masukKarantina + change.keluarKarantina +
            masukPindah - (item?.pindah?.jumlah ?? 0);
          if (ayamSehat < 0) throw fail(`Perubahan di ${before.pipa} melebihi ayam yang ada`);

          const data = {
            ayamSehat,
            ayamMati: change.ayamMati,
            ayamAfkir: change.ayamAfkir,
            masukKarantina: change.masukKarantina,
            keluarKarantina: change.keluarKarantina,
            userCreatorId: auth.user.id,
          };
          const { id } = await tx.populasiAyam.upsert({
            where: { pipaId_tanggal: { pipaId: before.pipaId, tanggal: date } },
            create: { ...data, kandangId, flockId: before.flockId, pipaId: before.pipaId, tanggal: date, umurAyam: day.umurAyam },
            update: data,
          });
          if (item) {
            await tx.ayamPindah.deleteMany({ where: { populasiAyamId: id } });
            if (item.pindah) await tx.ayamPindah.create({ data: { populasiAyamId: id, ...item.pindah } });
          }
        }
        await syncDay(tx, kandangId, date, auth.user.id);
      });
      res.status(mode === "create" ? 201 : 200).json(await populasiDay(prisma, kandangId, date));
    },
  ] as const;

populasiRouter.post("/:kandangId/:tanggal", ...save("create"));
populasiRouter.put("/:kandangId/:tanggal", ...save("update"));

populasiRouter.delete("/:kandangId/:tanggal", requirePermission("populasi.delete"), async (req, res) => {
  const { kandangId, tanggal } = dayParamSchema.parse(req.params);
  const auth = (await authenticate(req, res))!;
  const day = { kandangId, tanggal: new Date(tanggal) };
  await transaction(async (tx) => {
    if (await tx.populasiAyam.count({ where: { kandangId, tanggal: { gt: day.tanggal } } })) {
      throw fail("Hanya catatan terbaru yang bisa dihapus", 409);
    }
    if (await tx.populasiAyam.count({ where: { ...day, pengadaanDistribusiId: { not: null } } })) {
      throw fail("Catatan ini berasal dari pengadaan ayam. Ubah lewat Pengadaan Ayam.", 409);
    }
    const { count } = await tx.populasiAyam.deleteMany({ where: day });
    if (!count) throw fail("Record not found", 404);
    await syncDay(tx, kandangId, day.tanggal, auth.user.id);
  });
  res.status(204).end();
});
