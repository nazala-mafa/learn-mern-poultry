/**
 * Copies pengadaan, populasi, afkir and karantina ayam from the SPMS database (`pnpm db:import-populasi`).
 * SPMS is only read. Kandang, flocks and pipa are matched by name and created when missing; users are
 * matched by email and left empty otherwise. Uploaded files are not copied.
 *
 * Safe to re-run: a record that already exists here is skipped, never overwritten.
 */
import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";

type Id = bigint;
type Row = Record<string, any>;

// Dates are read as text so no timezone conversion can shift them.
const read = (table: string, dated = false) =>
  prisma.$queryRaw<Row[]>(
    Prisma.raw(
      `SELECT *${dated ? ", CAST(tanggal AS CHAR) AS tgl" : ""} FROM \`${env.SPMS_DATABASE_NAME}\`.\`${table}\` ORDER BY id`,
    ),
  );

async function main() {
  const [kandangs, flocks, pipas, users, customers, pengadaan, distribusi, populasi, pindah, afkir, karantina] =
    await Promise.all([
      read("kandang"), read("flock"), read("pipe"), read("users"), read("customer_ayam_afkir"),
      read("pengadaan_ayam", true), read("pengadaan_ayam_distribusi"), read("populasi_ayam", true),
      read("ayam_pindah"), read("ayam_afkir", true), read("karantina_populasi", true),
    ]);

  const summary = await prisma.$transaction(
    async (tx) => {
      const used = new Set([...pengadaan, ...populasi, ...karantina].map((r) => r.kandang_id as Id));
      const kandangIds = new Map<Id, number>();
      const flockIds = new Map<Id, number>();
      const pipaIds = new Map<Id, number>();
      for (const k of kandangs.filter((k) => used.has(k.id))) {
        const data = { nama: k.nama as string, strainId: Number(k.strain_id) };
        const { id } = (await tx.kandang.findFirst({ where: data })) ?? (await tx.kandang.create({ data }));
        kandangIds.set(k.id, id);
        for (const f of flocks.filter((f) => f.kandang_id === k.id)) {
          const where = { kandangId: id, nama: f.nama as string };
          const flock = (await tx.flock.findFirst({ where })) ?? (await tx.flock.create({ data: where }));
          flockIds.set(f.id, flock.id);
          for (const p of pipas.filter((p) => p.flock_id === f.id)) {
            const where = { flockId: flock.id, nama: p.nama as string };
            const pipa =
              (await tx.pipa.findFirst({ where })) ??
              (await tx.pipa.create({ data: { ...where, kapasitas: Number(p.kapasitas) } }));
            pipaIds.set(p.id, pipa.id);
          }
        }
      }
      const need = <T>(map: Map<Id, T>, id: Id, what: string) => {
        const value = map.get(id);
        if (value === undefined) throw new Error(`${what} ${id} not found in SPMS`);
        return value;
      };

      const local = new Map((await tx.user.findMany({ select: { id: true, email: true } })).map((u) => [u.email, u.id]));
      const userIds = new Map(users.map((u) => [u.id as Id, local.get(u.email)]));
      const userId = (id: Id | null) => (id === null ? null : (userIds.get(id) ?? null));
      const count = { pengadaan: 0, populasi: 0, afkir: 0, karantina: 0 };

      const distribusiIds = new Map<Id, number>();
      for (const p of pengadaan) {
        const kandangId = need(kandangIds, p.kandang_id, "Kandang");
        const tanggal = new Date(p.tgl);
        let header = await tx.pengadaanAyam.findFirst({ where: { kandangId, tanggal }, include: { distribusi: true } });
        const own = distribusi.filter((d) => d.pengadaan_ayam_id === p.id);
        if (!header) {
          header = await tx.pengadaanAyam.create({
            data: {
              kandangId,
              tanggal,
              userCreatorId: userId(p.pic_user_id),
              kondisiAyam: p.kondisi_ayam,
              umurAyam: Number(p.umur_ayam),
              penyesuaianHari: Number(p.penyesuaian_hari_umur_ayam),
              jumlahDatang: Number(p.jumlah_ayam_datang),
              jumlahMati: Number(p.jumlah_ayam_mati),
              jumlahSakit: Number(p.jumlah_ayam_sakit),
              catatan: p.catatan,
              distribusi: {
                create: own.map((d) => ({
                  flockId: need(flockIds, d.flock_id, "Flock"),
                  pipaId: need(pipaIds, d.pipe_id, "Pipa"),
                  jumlahAyam: Number(d.jumlah_ayam),
                })),
              },
            },
            include: { distribusi: true },
          });
          count.pengadaan += 1;
        }
        for (const d of own) {
          const match = header.distribusi.find((x) => x.pipaId === pipaIds.get(d.pipe_id));
          if (match) distribusiIds.set(d.id, match.id);
        }
      }

      const populasiRows = populasi
        .filter((r) => r.pipe_id !== null)
        .map((r) => ({
          pengadaanDistribusiId: distribusiIds.get(r.pengadaan_ayam_distribusi_id) ?? null,
          userCreatorId: userId(r.pic_user_id),
          tanggal: new Date(r.tgl),
          kandangId: need(kandangIds, r.kandang_id, "Kandang"),
          flockId: need(flockIds, r.flock_id, "Flock"),
          pipaId: need(pipaIds, r.pipe_id, "Pipa"),
          umurAyam: Number(r.umur_ayam_record),
          ayamSehat: Number(r.ayam_sehat),
          ayamMati: Number(r.ayam_mati),
          ayamAfkir: Number(r.ayam_afkir),
          masukKarantina: Number(r.ayam_masuk_karantina),
          keluarKarantina: Number(r.ayam_keluar_karantina),
        }));
      count.populasi = (await tx.populasiAyam.createMany({ data: populasiRows, skipDuplicates: true })).count;

      const sourcePopulasi = new Map(populasi.map((r) => [r.id as Id, r]));
      for (const move of pindah) {
        const source = sourcePopulasi.get(move.populasi_ayam_id);
        if (!source) continue;
        const row = await tx.populasiAyam.findUnique({
          where: { pipaId_tanggal: { pipaId: need(pipaIds, move.asal_pipe_id, "Pipa"), tanggal: new Date(source.tgl) } },
          include: { pindah: true },
        });
        if (row && !row.pindah.length) {
          await tx.ayamPindah.create({
            data: { populasiAyamId: row.id, tujuanPipaId: need(pipaIds, move.tujuan_pipe_id, "Pipa"), jumlah: Number(move.jumlah_perubahan) },
          });
        }
      }

      const customerNames = new Map(customers.map((c) => [c.id as Id, c.nama as string]));
      for (const a of afkir) {
        const day = { kandangId: need(kandangIds, a.kandang_id, "Kandang"), tanggal: new Date(a.tgl) };
        if (await tx.ayamAfkir.findFirst({ where: day })) continue;
        const nama = customerNames.get(a.customer_ayam_afkir_id);
        const customer = nama ? await tx.customerAyamAfkir.upsert({ where: { nama }, create: { nama }, update: {} }) : null;
        await tx.ayamAfkir.create({
          data: {
            ...day,
            umurAyam: Number(a.umur_ayam),
            userPicId: userId(a.pic_user_id),
            customerId: customer?.id ?? null,
            hargaJual: a.harga_jual,
            penyebabAfkir: a.penyebab_afkir,
          },
        });
        count.afkir += 1;
      }

      const karantinaRows = karantina.map((k) => ({
        kandangId: need(kandangIds, k.kandang_id, "Kandang"),
        tanggal: new Date(k.tgl),
        userCreatorId: userId(k.pic_user_id),
        totalAyam: Number(k.total_ayam_karantina),
        ayamMati: Number(k.ayam_mati),
        ayamAfkir: Number(k.ayam_afkir),
        pemberianPakan: k.pemberian_pakan,
        sisaPakan: k.sisa_pakan,
        telurBagus: Number(k.jumlah_telur_bagus),
        telurRetak: Number(k.jumlah_telur_retak),
        telurRusak: Number(k.jumlah_telur_rusak),
        beratBagus: Number(k.berat_telur_bagus),
        beratRetak: Number(k.berat_telur_retak),
        beratRusak: Number(k.berat_telur_rusak),
        pengobatan: k.pengobatan_yang_dilakukan,
        jumlahDiobati: Number(k.jumlah_ayam_diobati),
        penyemprotan: k.penyemprotan,
        vaksin: k.vaksin,
        catatan: k.catatan,
      }));
      count.karantina = (await tx.karantinaAyam.createMany({ data: karantinaRows, skipDuplicates: true })).count;
      return count;
    },
    { timeout: 300_000 },
  );

  console.log("Imported from SPMS:", summary);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
