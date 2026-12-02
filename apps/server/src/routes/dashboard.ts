import { Router } from "express";
import { isoDate } from "../lib/populasi.js";
import { prisma } from "../lib/prisma.js";
import { standarProduksi } from "../lib/spms-strains.js";
import { requirePermission } from "../middlewares/auth.js";
import { dashboardKandangQuerySchema } from "../schemas/dashboard.js";

const ratio = (a: number, b: number) => (b ? a / b : null);

/** Running totals of one age week. */
const emptyWeek = (umur: number, mulai: Date) => ({
  umur,
  mulai,
  // Egg days.
  butir: 0,
  ekor: 0,
  ekorAwal: 0,
  bagus: 0,
  beratBagus: 0,
  // Days with both eggs and a recorded feed leftover.
  fcrPakan: 0,
  fcrTelur: 0,
  // Days with a recorded feed leftover.
  pakan: 0,
  pakanEkor: 0,
  mati: 0,
  afkir: 0,
});

export const dashboardRouter = Router();

dashboardRouter.get("/kandang", requirePermission("kandang.read"), async (req, res) => {
  const { kandangId, dateStart, dateEnd } = dashboardKandangQuerySchema.parse(req.query);
  const kandang = await prisma.kandang.findUniqueOrThrow({ where: { id: kandangId } });
  // History before `dateStart` is still needed for the totals of the summary.
  const where = { kandangId, tanggal: { lte: dateEnd ? new Date(dateEnd) : undefined } };
  const [telur, pakan, populasi, karantina, pengadaan, standar] = await Promise.all([
    prisma.produksiTelur.findMany({ where, include: { items: true } }),
    prisma.perhitunganPakan.findMany({ where, include: { items: true, sisaPakan: true } }),
    prisma.populasiAyam.findMany({ where }),
    prisma.karantinaAyam.findMany({ where }),
    prisma.pengadaanAyam.aggregate({ where, _sum: { jumlahDatang: true } }),
    standarProduksi(kandang.strainId),
  ]);

  const start = dateStart ? new Date(dateStart) : null;
  const weeks = new Map<number, ReturnType<typeof emptyWeek>>();
  let dataTerakhir: Date | null = null;
  /** The week of a record, or null when the record is before the range. */
  const weekOf = (umur: number, tanggal: Date) => {
    if (start && tanggal < start) return null;
    if (!dataTerakhir || tanggal > dataTerakhir) dataTerakhir = tanggal;
    let week = weeks.get(umur);
    if (!week) weeks.set(umur, (week = emptyWeek(umur, tanggal)));
    if (tanggal < week.mulai) week.mulai = tanggal;
    return week;
  };

  // Feed consumed (kg) per day, only where the leftover is recorded.
  const konsumsi = new Map<number, number>();
  for (const feed of pakan) {
    if (!feed.sisaPakan.length) continue;
    const kg =
      feed.items.reduce((sum, i) => sum + i.jumlahAyam * i.pemberianPakanPerEkor, 0) / 1000 -
      feed.sisaPakan.reduce((sum, s) => sum + Number(s.sisaPakanPerFlockKg), 0);
    konsumsi.set(feed.tanggal.getTime(), kg);
    const week = weekOf(feed.umurAyam, feed.tanggal);
    if (!week) continue;
    week.pakan += kg;
    week.pakanEkor += feed.items.reduce((sum, i) => sum + i.jumlahAyam, 0);
  }

  for (const harvest of telur) {
    const week = weekOf(harvest.umurAyam, harvest.tanggal);
    if (!week) continue;
    let berat = 0;
    for (const i of harvest.items) {
      week.butir += i.jumlahBagus + i.jumlahPutih + i.jumlahReject;
      week.bagus += i.jumlahBagus;
      week.beratBagus += Number(i.beratBagus);
      berat += Number(i.beratBagus) + Number(i.beratPutih) + Number(i.beratReject);
    }
    week.ekor += harvest.jumlahAyam;
    week.ekorAwal += harvest.jumlahAyamPengadaan;
    const kg = konsumsi.get(harvest.tanggal.getTime());
    if (kg === undefined) continue;
    week.fcrPakan += kg;
    week.fcrTelur += berat;
  }

  let mati = 0;
  let afkir = 0;
  const losses = [
    ...populasi.map((r) => ({ tanggal: r.tanggal, umur: r.umurAyam, mati: r.ayamMati, afkir: r.ayamAfkir })),
    // Quarantine rows carry no age: use the age of the population rows of that day.
    ...karantina.map((r) => ({
      tanggal: r.tanggal,
      umur: populasi.find((p) => p.tanggal.getTime() === r.tanggal.getTime())?.umurAyam,
      mati: r.ayamMati,
      afkir: r.ayamAfkir,
    })),
  ];
  for (const loss of losses) {
    mati += loss.mati;
    afkir += loss.afkir;
    const week = loss.umur === undefined ? null : weekOf(loss.umur, loss.tanggal);
    if (!week) continue;
    week.mati += loss.mati;
    week.afkir += loss.afkir;
  }

  const rows = [...weeks.values()]
    .sort((a, b) => a.umur - b.umur)
    .map((w) => {
      const hhp = ratio(w.butir * 100, w.ekorAwal);
      const eggWeight = ratio(w.beratBagus * 1000, w.bagus);
      const std = standar.get(w.umur);
      return {
        umur: w.umur,
        mulai: isoDate(w.mulai),
        hdp: ratio(w.butir * 100, w.ekor),
        hhp,
        eggWeight,
        eggMass: hhp === null || eggWeight === null ? null : (hhp * eggWeight) / 100,
        fcr: ratio(w.fcrPakan, w.fcrTelur),
        feed: ratio(w.pakan * 1000, w.pakanEkor),
        mati: w.mati,
        afkir: w.afkir,
        standar: {
          hdp: std?.hdp ?? null,
          hhp: std?.hhp ?? null,
          eggWeight: std?.eggWeight ?? null,
          eggMass: std?.eggMass ?? null,
          fcr: std?.fcr ?? null,
          feed: std?.feed ?? null,
        },
      };
    });

  const ayamAwal = pengadaan._sum.jumlahDatang ?? 0;
  const last = rows.findLast((r) => standar.get(r.umur)?.mortality != null);
  res.json({
    weeks: rows,
    summary: {
      kandang: kandang.nama,
      ayamAwal,
      mati,
      afkir,
      hidup: ayamAwal - mati - afkir,
      standarMati: last ? standar.get(last.umur)!.mortality : null,
      standarUmur: last?.umur ?? null,
      dataTerakhir: dataTerakhir && isoDate(dataTerakhir),
    },
  });
});
