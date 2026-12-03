import { transaction } from "./populasi.js";
import { prisma } from "./prisma.js";

/** What `deleteKandang` would remove, counted per kind of record. */
export async function kandangDeleteImpact(id: number) {
  await prisma.kandang.findUniqueOrThrow({ where: { id }, select: { id: true } });
  const where = { kandangId: id };
  const [flock, pipa, anakKandang, treatment, pemberianPakan, produksiTelur, pengadaan, berkas, populasi, afkir, karantina, sampling] =
    await Promise.all([
      prisma.flock.count({ where }),
      prisma.pipa.count({ where: { flock: where } }),
      prisma.kandangUser.count({ where }),
      prisma.treatmentJadwal.count({ where: { treatment: where } }),
      prisma.perhitunganPakan.count({ where }),
      prisma.produksiTelur.count({ where }),
      prisma.pengadaanAyam.count({ where }),
      prisma.pengadaanAyamBerkas.count({ where: { pengadaanAyam: where } }),
      // One record per day, as in the populasi menu.
      prisma.populasiAyam.groupBy({ by: ["tanggal"], where }).then((days) => days.length),
      prisma.ayamAfkir.count({ where }),
      prisma.karantinaAyam.count({ where }),
      prisma.samplingBobot.count({ where }),
    ]);
  return { flock, pipa, anakKandang, treatment, pemberianPakan, produksiTelur, pengadaan, berkas, populasi, afkir, karantina, sampling };
}

/**
 * Removes a kandang with its whole history, all or nothing. Children come first because
 * most relations are `onDelete: Restrict`; the rest (items, flocks, pipa, ...) cascade.
 */
export async function deleteKandang(id: number) {
  const where = { kandangId: id };
  await transaction(async (tx) => {
    // Cascades to the flocks of each jadwal.
    await tx.treatmentJadwal.deleteMany({ where: { treatment: where } });
    await tx.treatment.deleteMany({ where });
    await tx.perhitunganPakan.deleteMany({ where });
    await tx.produksiTelur.deleteMany({ where });
    await tx.ayamPindah.deleteMany({ where: { tujuanPipa: { flock: where } } });
    await tx.populasiAyam.deleteMany({ where });
    await tx.pengadaanAyam.deleteMany({ where });
    await tx.ayamAfkir.deleteMany({ where });
    await tx.karantinaAyam.deleteMany({ where });
    await tx.samplingBobot.deleteMany({ where });
    await tx.kandang.delete({ where: { id } });
  });
}
