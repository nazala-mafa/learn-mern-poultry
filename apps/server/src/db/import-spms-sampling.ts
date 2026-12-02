/**
 * Copies sampling_bobot_ayam and its weights from the SPMS database (`pnpm db:import-sampling`).
 * SPMS is only read. Kandang are matched by name and strain and created when missing; users are
 * matched by email and left empty otherwise.
 *
 * Safe to re-run: a kandang + date that already exists here is skipped, never overwritten.
 */
import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";

const table = (name: string) => Prisma.raw(`\`${env.SPMS_DATABASE_NAME}\`.\`${name}\``);

type Id = bigint;

async function main() {
  const [kandangs, users, headers, ekor] = await Promise.all([
    prisma.$queryRaw<{ id: Id; nama: string; strain_id: Id }[]>`SELECT id, nama, strain_id FROM ${table("kandang")}`,
    prisma.$queryRaw<{ id: Id; email: string }[]>`SELECT id, email FROM ${table("users")}`,
    // Dates are read as text so no timezone conversion can shift them.
    prisma.$queryRaw<
      { id: Id; kandang_id: Id; pencatat_user_id: Id; tanggal: string; umur: number; jumlah_ayam_saat_ini: number }[]
    >`SELECT id, kandang_id, pencatat_user_id, CAST(tanggal AS CHAR) AS tanggal, umur, jumlah_ayam_saat_ini
      FROM ${table("sampling_bobot_ayam")} ORDER BY id`,
    prisma.$queryRaw<{ sampling_bobot_ayam_id: Id; bobot_per_kg: Prisma.Decimal }[]>`
      SELECT sampling_bobot_ayam_id, bobot_per_kg FROM ${table("sampling_bobot_ayam_per_ekor")} ORDER BY id`,
  ]);

  const summary = await prisma.$transaction(
    async (tx) => {
      const localUsers = new Map((await tx.user.findMany({ select: { id: true, email: true } })).map((u) => [u.email, u.id]));
      const userIds = new Map(users.map((u) => [u.id, localUsers.get(u.email)]));
      const kandangIds = new Map<Id, number>();

      const count = { sampling: 0, ekor: 0, skipped: 0 };
      for (const header of headers) {
        let kandangId = kandangIds.get(header.kandang_id);
        if (kandangId === undefined) {
          const source = kandangs.find((k) => k.id === header.kandang_id);
          if (!source) throw new Error(`Kandang ${header.kandang_id} not found in SPMS`);
          const data = { nama: source.nama, strainId: Number(source.strain_id) };
          kandangId = ((await tx.kandang.findFirst({ where: data })) ?? (await tx.kandang.create({ data }))).id;
          kandangIds.set(header.kandang_id, kandangId);
        }
        const tanggal = new Date(header.tanggal);
        if (await tx.samplingBobot.findFirst({ where: { kandangId, tanggal } })) {
          count.skipped += 1;
          continue;
        }
        const own = ekor.filter((e) => e.sampling_bobot_ayam_id === header.id);
        await tx.samplingBobot.create({
          data: {
            kandangId,
            tanggal,
            umurAyam: Number(header.umur),
            jumlahAyam: Number(header.jumlah_ayam_saat_ini),
            userCreatorId: userIds.get(header.pencatat_user_id) ?? null,
            ekor: { create: own.map((e) => ({ bobotKg: e.bobot_per_kg })) },
          },
        });
        count.sampling += 1;
        count.ekor += own.length;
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
