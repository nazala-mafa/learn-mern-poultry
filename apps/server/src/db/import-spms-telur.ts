/**
 * Copies produksi_telur and produksi_telur_item from the SPMS database (`pnpm db:import-telur`).
 * SPMS is only read. Kandang and flocks are matched by name and created when missing; users are
 * matched by email and left empty otherwise. Bird counts are taken from SPMS population records.
 *
 * Safe to re-run: a kandang + date that already exists here is skipped, never overwritten.
 */
import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";

const table = (name: string) => Prisma.raw(`\`${env.SPMS_DATABASE_NAME}\`.\`${name}\``);

type Id = bigint;

async function main() {
  const [kandangs, flocks, users, headers, items, populasi, pengadaan] = await Promise.all([
    prisma.$queryRaw<{ id: Id; nama: string; strain_id: Id }[]>`SELECT id, nama, strain_id FROM ${table("kandang")}`,
    prisma.$queryRaw<{ id: Id; nama: string; kandang_id: Id }[]>`SELECT id, nama, kandang_id FROM ${table("flock")} ORDER BY id`,
    prisma.$queryRaw<{ id: Id; email: string }[]>`SELECT id, email FROM ${table("users")}`,
    // Dates are read as text so no timezone conversion can shift them.
    prisma.$queryRaw<{ id: Id; kandang_id: Id; pic_user_id: Id | null; tanggal: string; umur_ayam: number }[]>`
      SELECT id, kandang_id, pic_user_id, CAST(tanggal AS CHAR) AS tanggal, umur_ayam FROM ${table("produksi_telur")} ORDER BY id`,
    prisma.$queryRaw<
      {
        produksi_telur_id: Id;
        flock_id: Id;
        jumlah_telur_bagus: number;
        jumlah_telur_putih: number;
        jumlah_telur_reject: number;
        berat_telur_bagus: Prisma.Decimal;
        berat_telur_putih: Prisma.Decimal;
        berat_telur_reject: Prisma.Decimal;
      }[]
    >`SELECT * FROM ${table("produksi_telur_item")}`,
    prisma.$queryRaw<{ kandang_id: Id; tanggal: string; jumlah: Prisma.Decimal }[]>`
      SELECT kandang_id, CAST(tanggal AS CHAR) AS tanggal, SUM(ayam_sehat) AS jumlah FROM ${table("populasi_ayam")}
      GROUP BY kandang_id, tanggal ORDER BY tanggal`,
    prisma.$queryRaw<{ kandang_id: Id; tanggal: string; jumlah: number }[]>`
      SELECT kandang_id, CAST(tanggal AS CHAR) AS tanggal, jumlah_ayam_masuk_kandang AS jumlah FROM ${table("pengadaan_ayam")}`,
  ]);

  const summary = await prisma.$transaction(
    async (tx) => {
      const used = new Set(headers.map((h) => h.kandang_id));
      const kandangIds = new Map<Id, number>();
      const flockIds = new Map<Id, number>();
      for (const source of kandangs.filter((k) => used.has(k.id))) {
        const data = { nama: source.nama, strainId: Number(source.strain_id) };
        const { id } = (await tx.kandang.findFirst({ where: data })) ?? (await tx.kandang.create({ data }));
        kandangIds.set(source.id, id);
        for (const flock of flocks.filter((f) => f.kandang_id === source.id)) {
          const where = { kandangId: id, nama: flock.nama };
          const target = (await tx.flock.findFirst({ where })) ?? (await tx.flock.create({ data: where }));
          flockIds.set(flock.id, target.id);
        }
      }

      const localUsers = new Map((await tx.user.findMany({ select: { id: true, email: true } })).map((u) => [u.email, u.id]));
      const userIds = new Map(users.map((u) => [u.id, localUsers.get(u.email)]));

      const count = { produksi: 0, item: 0, skipped: 0 };
      for (const header of headers) {
        const kandangId = kandangIds.get(header.kandang_id);
        if (kandangId === undefined) throw new Error(`Kandang ${header.kandang_id} not found in SPMS`);
        const tanggal = new Date(header.tanggal);
        if (await tx.produksiTelur.findFirst({ where: { kandangId, tanggal } })) {
          count.skipped += 1;
          continue;
        }
        const own = (list: { kandang_id: Id; tanggal: string }[]) =>
          list.filter((r) => r.kandang_id === header.kandang_id && r.tanggal <= header.tanggal);
        const ownItems = items.filter((i) => i.produksi_telur_id === header.id);
        await tx.produksiTelur.create({
          data: {
            kandangId,
            tanggal,
            umurAyam: Number(header.umur_ayam),
            // The latest population on or before that day.
            jumlahAyam: Number((own(populasi).at(-1) as (typeof populasi)[number] | undefined)?.jumlah ?? 0),
            jumlahAyamPengadaan: (own(pengadaan) as typeof pengadaan).reduce((sum, p) => sum + Number(p.jumlah), 0),
            userCreatorId: header.pic_user_id === null ? null : (userIds.get(header.pic_user_id) ?? null),
            items: {
              create: ownItems.map((i) => {
                const flockId = flockIds.get(i.flock_id);
                if (flockId === undefined) throw new Error(`Flock ${i.flock_id} not found in SPMS`);
                return {
                  flockId,
                  jumlahBagus: Number(i.jumlah_telur_bagus),
                  jumlahPutih: Number(i.jumlah_telur_putih),
                  jumlahReject: Number(i.jumlah_telur_reject),
                  beratBagus: i.berat_telur_bagus,
                  beratPutih: i.berat_telur_putih,
                  beratReject: i.berat_telur_reject,
                };
              }),
            },
          },
        });
        count.produksi += 1;
        count.item += ownItems.length;
      }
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
