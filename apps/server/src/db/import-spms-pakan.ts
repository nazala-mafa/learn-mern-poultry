/**
 * Copies perhitungan_pakan, perhitungan_pakan_item and pemberian_pakan_sisa_pakan from the SPMS
 * database (`pnpm db:import-pakan`). SPMS is only read. Kandang, flocks, pipa and jenis pakan are
 * matched by name and created when missing; users are matched by email and left empty otherwise.
 *
 * Safe to re-run: a kandang + date that already exists here is skipped, never overwritten.
 */
import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";

const rows = <T>(columns: string, from: string) =>
  prisma.$queryRaw<T[]>`SELECT ${Prisma.raw(columns)} FROM ${Prisma.raw(`\`${env.SPMS_DATABASE_NAME}\`.\`${from}\``)} ORDER BY id`;

type Id = bigint;
type Stamps = { created_at: Date | null; updated_at: Date | null };
const stamps = ({ created_at, updated_at }: Stamps) => ({
  createdAt: created_at ?? undefined,
  updatedAt: updated_at ?? undefined,
});
/** Dates and times are read as text so no timezone conversion can shift them. */
const time = (value: string) => new Date(`1970-01-01T${value}Z`);

/** Looks up a mapped id; a miss means the source data is inconsistent, so abort everything. */
const need = <T>(map: Map<number, T>, id: Id, what: string) => {
  const mapped = map.get(Number(id));
  if (mapped === undefined) throw new Error(`${what} ${id} not found in SPMS`);
  return mapped;
};

const groupBy = <T extends { perhitungan_pakan_id: Id }>(list: T[]) => {
  const groups = new Map<number, T[]>();
  for (const row of list) {
    const key = Number(row.perhitungan_pakan_id);
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  return groups;
};

async function main() {
  const [kandangs, flocks, pipes, jenis, users, headers, items, sisa] = await Promise.all([
    rows<{ id: Id; nama: string; strain_id: Id }>("id, nama, strain_id", "kandang"),
    rows<{ id: Id; nama: string; kandang_id: Id }>("id, nama, kandang_id", "flock"),
    rows<{ id: Id; nama: string; flock_id: Id; kapasitas: number }>("id, nama, flock_id, kapasitas", "pipe"),
    rows<{ id: Id; nama: string }>("id, nama", "jenis_pakan"),
    rows<{ id: Id; email: string }>("id, email", "users"),
    rows<
      Stamps & {
        id: Id;
        tanggal: string;
        umur_ayam: number;
        user_creator_id: Id;
        user_executor_id: Id | null;
        jenis_pakan_id: Id;
        kandang_id: Id;
        pagi: Prisma.Decimal | null;
        sore: Prisma.Decimal | null;
        waktu_pagi: string;
        waktu_sore: string;
        catatan: string | null;
      }
    >(
      `id, CAST(tanggal_pemberian_pakan AS CHAR) AS tanggal, umur_ayam, user_creator_id, user_executor_id, jenis_pakan_id,
       kandang_id, proporsi_pemberian_pagi AS pagi, proporsi_pemberian_sore AS sore,
       CAST(waktu_pemberian_pagi AS CHAR) AS waktu_pagi, CAST(waktu_pemberian_sore AS CHAR) AS waktu_sore,
       catatan, created_at, updated_at`,
      "perhitungan_pakan",
    ),
    rows<Stamps & { perhitungan_pakan_id: Id; flock_id: Id; pipe_id: Id; jumlah_ayam: number; pemberian_pakan_per_ekor: number }>(
      "perhitungan_pakan_id, flock_id, pipe_id, jumlah_ayam, pemberian_pakan_per_ekor, created_at, updated_at",
      "perhitungan_pakan_item",
    ),
    rows<Stamps & { perhitungan_pakan_id: Id; flock_id: Id; sisa: Prisma.Decimal | null }>(
      "perhitungan_pakan_id, flock_id, sisa_pakan_per_flock_kg AS sisa, created_at, updated_at",
      "pemberian_pakan_sisa_pakan",
    ),
  ]);

  const itemsOf = groupBy(items);
  const sisaOf = groupBy(sisa);

  const summary = await prisma.$transaction(
    async (tx) => {
      const usedKandang = new Set(headers.map((h) => Number(h.kandang_id)));
      const kandangIds = new Map<number, number>();
      const flockIds = new Map<number, number>();
      const pipaIds = new Map<number, number>();
      for (const source of kandangs.filter((k) => usedKandang.has(Number(k.id)))) {
        const data = { nama: source.nama, strainId: Number(source.strain_id) };
        const { id } = (await tx.kandang.findFirst({ where: data })) ?? (await tx.kandang.create({ data }));
        kandangIds.set(Number(source.id), id);
        for (const flock of flocks.filter((f) => f.kandang_id === source.id)) {
          const where = { kandangId: id, nama: flock.nama };
          const target = (await tx.flock.findFirst({ where })) ?? (await tx.flock.create({ data: where }));
          flockIds.set(Number(flock.id), target.id);
          for (const pipe of pipes.filter((p) => p.flock_id === flock.id)) {
            const match = { flockId: target.id, nama: pipe.nama };
            const pipa =
              (await tx.pipa.findFirst({ where: match })) ??
              (await tx.pipa.create({ data: { ...match, kapasitas: Number(pipe.kapasitas) } }));
            pipaIds.set(Number(pipe.id), pipa.id);
          }
        }
      }

      const jenisIds = new Map<number, number>();
      for (const { id, nama } of jenis) {
        jenisIds.set(Number(id), (await tx.jenisPakan.upsert({ where: { nama }, create: { nama }, update: {} })).id);
      }

      const localUsers = new Map((await tx.user.findMany({ select: { id: true, email: true } })).map((u) => [u.email, u.id]));
      const userIds = new Map(users.map((u) => [Number(u.id), localUsers.get(u.email)]));
      const userId = (id: Id | null) => (id === null ? null : (userIds.get(Number(id)) ?? null));

      const count = { perhitungan: 0, item: 0, sisa: 0, skipped: 0 };
      for (const header of headers) {
        const kandangId = need(kandangIds, header.kandang_id, "Kandang");
        const tanggal = new Date(header.tanggal);
        if (await tx.perhitunganPakan.findFirst({ where: { kandangId, tanggal } })) {
          count.skipped += 1;
          continue;
        }
        const ownItems = itemsOf.get(Number(header.id)) ?? [];
        const ownSisa = (sisaOf.get(Number(header.id)) ?? []).filter((s) => s.sisa !== null);
        await tx.perhitunganPakan.create({
          data: {
            kandangId,
            tanggal,
            umurAyam: Number(header.umur_ayam),
            userCreatorId: userId(header.user_creator_id),
            userExecutorId: userId(header.user_executor_id),
            jenisPakanId: need(jenisIds, header.jenis_pakan_id, "Jenis pakan"),
            proporsiPemberianPagi: header.pagi ?? 0,
            proporsiPemberianSore: header.sore ?? 0,
            waktuPemberianPagi: time(header.waktu_pagi),
            waktuPemberianSore: time(header.waktu_sore),
            catatan: header.catatan,
            ...stamps(header),
            items: {
              create: ownItems.map((i) => ({
                flockId: need(flockIds, i.flock_id, "Flock"),
                pipaId: need(pipaIds, i.pipe_id, "Pipe"),
                jumlahAyam: Number(i.jumlah_ayam),
                pemberianPakanPerEkor: Number(i.pemberian_pakan_per_ekor),
                ...stamps(i),
              })),
            },
            sisaPakan: {
              create: ownSisa.map((s) => ({
                flockId: need(flockIds, s.flock_id, "Flock"),
                sisaPakanPerFlockKg: s.sisa!,
                ...stamps(s),
              })),
            },
          },
        });
        count.perhitungan += 1;
        count.item += ownItems.length;
        count.sisa += ownSisa.length;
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
