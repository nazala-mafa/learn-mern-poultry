import type { Prisma } from "../generated/prisma/client.js";
import { prisma } from "./prisma.js";

// Satisfied by both the client and a transaction.
type Db = Omit<typeof prisma, "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends">;

export const fail = (message: string, status = 400) => Object.assign(new Error(message), { status });
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
export const userName = (u: { name: string | null; email: string } | null) => u && (u.name ?? u.email);
export const userSelect = { select: { name: true, email: true } } as const;

/** Age in weeks on a day, counted from the kandang's latest pengadaan; null without one. */
export async function umurAyam(db: Db, kandangId: number, tanggal: Date) {
  const latest = await db.pengadaanAyam.findFirst({ where: { kandangId, tanggal: { lte: tanggal } }, orderBy: { tanggal: "desc" } });
  if (!latest) return null;
  const days = (tanggal.getTime() - latest.tanggal.getTime()) / 86_400_000 + latest.penyesuaianHari;
  return latest.umurAyam + Math.max(0, Math.floor(days / 7));
}

/** Birds in quarantine at the end of a day: everything that went in minus everything that came out. */
export async function saldoKarantina(db: Db, kandangId: number, tanggal: Prisma.DateTimeFilter["lte"]) {
  const { _sum } = await db.populasiAyam.aggregate({
    where: { kandangId, tanggal: { lte: tanggal } },
    _sum: { masukKarantina: true, keluarKarantina: true },
  });
  return (_sum.masukKarantina ?? 0) - (_sum.keluarKarantina ?? 0);
}

/** Keeps the afkir and karantina records of one kandang and day in step with its population rows. */
export async function syncDay(db: Db, kandangId: number, tanggal: Date, userId: number) {
  const day = { kandangId, tanggal };
  const key = { kandangId_tanggal: day };
  const { _sum } = await db.populasiAyam.aggregate({ where: day, _sum: { ayamAfkir: true } });
  if (_sum.ayamAfkir) {
    const umur = (await db.populasiAyam.findFirstOrThrow({ where: day })).umurAyam;
    // Customer, price and cause are entered in the afkir menu and are left alone.
    await db.ayamAfkir.upsert({ where: key, create: { ...day, umurAyam: umur }, update: { umurAyam: umur } });
  } else {
    await db.ayamAfkir.deleteMany({ where: day });
  }

  const totalAyam = await saldoKarantina(db, kandangId, tanggal);
  const current = await db.karantinaAyam.findUnique({ where: key });
  if (totalAyam > 0) {
    await db.karantinaAyam.upsert({ where: key, create: { ...day, totalAyam, userCreatorId: userId }, update: { totalAyam } });
  } else if (current) {
    // A record somebody filled in is kept, only an empty one goes.
    const filled = [
      current.ayamMati, current.ayamAfkir, Number(current.pemberianPakan), Number(current.sisaPakan), current.telurBagus,
      current.telurRetak, current.telurRusak, current.jumlahDiobati, current.pengobatan, current.penyemprotan,
      current.vaksin, current.catatan,
    ].some(Boolean);
    if (filled) await db.karantinaAyam.update({ where: key, data: { totalAyam: 0 } });
    else await db.karantinaAyam.delete({ where: key });
  }
}

/** The editable table of one kandang and day: every pipa with its count before the day's changes. */
export async function populasiDay(db: Db, kandangId: number, tanggal: Date) {
  const kandang = await db.kandang.findUniqueOrThrow({
    where: { id: kandangId },
    include: { flocks: { orderBy: { id: "asc" }, include: { pipas: { orderBy: { id: "asc" } } } } },
  });
  const [rows, previous, latest] = await Promise.all([
    db.populasiAyam.findMany({ where: { kandangId, tanggal }, include: { pindah: true, distribusi: true } }),
    db.populasiAyam.findMany({
      where: { kandangId, tanggal: { lt: tanggal } },
      orderBy: [{ pipaId: "asc" }, { tanggal: "desc" }],
      distinct: ["pipaId"],
    }),
    db.populasiAyam.findFirst({ where: { kandangId }, orderBy: { tanggal: "desc" } }),
  ]);
  const byPipa = new Map(rows.map((r) => [r.pipaId, r]));
  const before = new Map(previous.map((r) => [r.pipaId, r.ayamSehat]));

  const items = kandang.flocks.flatMap((flock) =>
    flock.pipas.map((pipa) => {
      const row = byPipa.get(pipa.id);
      const pindah = row?.pindah[0];
      return {
        flockId: flock.id,
        flock: flock.nama,
        pipaId: pipa.id,
        pipa: pipa.nama,
        sehatSebelum: row?.distribusi?.jumlahAyam ?? before.get(pipa.id) ?? 0,
        ayamMati: row?.ayamMati ?? 0,
        ayamAfkir: row?.ayamAfkir ?? 0,
        masukKarantina: row?.masukKarantina ?? 0,
        keluarKarantina: row?.keluarKarantina ?? 0,
        pindah: pindah ? { tujuanPipaId: pindah.tujuanPipaId, jumlah: pindah.jumlah } : null,
        distribusiId: row?.pengadaanDistribusiId ?? null,
      };
    }),
  );

  return {
    kandangId,
    kandang: kandang.nama,
    tanggal: isoDate(tanggal),
    umurAyam: rows[0]?.umurAyam ?? (await umurAyam(db, kandangId, tanggal)),
    karantinaSebelum: await saldoKarantina(db, kandangId, new Date(tanggal.getTime() - 86_400_000)),
    exists: rows.length > 0,
    /** Only the newest day of a kandang can change. */
    editable: !latest || latest.tanggal <= tanggal,
    items,
  };
}

export const transaction = <T>(run: (db: Db) => Promise<T>) => prisma.$transaction(run, { timeout: 30_000 });
