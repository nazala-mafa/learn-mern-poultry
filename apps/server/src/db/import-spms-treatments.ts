/**
 * Copies the treatment history of the SPMS database into this app (`pnpm db:import-treatments`).
 * SPMS is only read. Kandang, flocks, and jenis/metode treatment are matched by name and created
 * when missing; users are matched by email and left empty otherwise.
 *
 * Safe to re-run: a kandang + date that already has treatments here is skipped, never overwritten.
 */
import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";

const table = (name: string) => Prisma.raw(`\`${env.SPMS_DATABASE_NAME}\`.\`${name}\``);
const rows = <T>(columns: string, from: string) =>
  prisma.$queryRaw<T[]>`SELECT ${Prisma.raw(columns)} FROM ${table(from)} ORDER BY id`;

type Id = bigint;
type Named = { id: Id; nama: string };
type Stamps = { created_at: Date | null; updated_at: Date | null };
type Execution = { executed_at: string | null; executed_by: Id | null };

/** Dates and times are read as text so no timezone conversion can shift them. */
const time = (value: string | null) => (value === null ? null : new Date(`1970-01-01T${value}Z`));
const timeColumn = (name: string) => `CAST(${name} AS CHAR) AS ${name}`;
const stamps = ({ created_at, updated_at }: Stamps) => ({
  createdAt: created_at ?? undefined,
  updatedAt: updated_at ?? undefined,
});

/** Looks up a mapped id; a miss means the source data is inconsistent, so abort everything. */
const need = (map: Map<number, number>, id: Id, what: string) => {
  const mapped = map.get(Number(id));
  if (mapped === undefined) throw new Error(`${what} ${id} not found in SPMS`);
  return mapped;
};

async function main() {
  const [kandangs, flocks, jenis, metode, users, headers, jadwal, jadwalFlocks] = await Promise.all([
    rows<Named & { strain_id: Id }>("id, nama, strain_id", "kandang"),
    rows<Named & { kandang_id: Id }>("id, nama, kandang_id", "flock"),
    rows<Named>("id, nama", "jenis_treatment"),
    rows<Named>("id, nama", "metode_treatment"),
    rows<{ id: Id; email: string }>("id, email", "users"),
    rows<Stamps & { id: Id; kandang_id: Id; tanggal: string; user_creator_id: Id }>(
      "id, kandang_id, CAST(tanggal AS CHAR) AS tanggal, user_creator_id, created_at, updated_at",
      "treatment",
    ),
    rows<
      Stamps &
        Execution & {
          id: Id;
          treatment_id: Id;
          jenis_treatment_id: Id;
          metode_treatment_id: Id;
          merk_ovk: string;
          area: string | null;
          dosis: string | null;
          waktu: string;
          cancelled_at: Date | null;
          cancelled_by: Id | null;
          alasan_batal: string | null;
        }
    >(
      `id, treatment_id, jenis_treatment_id, metode_treatment_id, merk_ovk, area, dosis, ${timeColumn("waktu")},
       ${timeColumn("executed_at")}, executed_by, cancelled_at, cancelled_by, alasan_batal, created_at, updated_at`,
      "treatment_jadwal",
    ),
    rows<Stamps & Execution & { treatment_jadwal_id: Id; flock_id: Id }>(
      `treatment_jadwal_id, flock_id, ${timeColumn("executed_at")}, executed_by, created_at, updated_at`,
      "treatment_jadwal_flock",
    ),
  ]);

  const summary = await prisma.$transaction(
    async (tx) => {
      const usedKandang = new Set(headers.map((h) => Number(h.kandang_id)));
      const kandangIds = new Map<number, number>();
      const flockIds = new Map<number, number>();
      for (const source of kandangs.filter((k) => usedKandang.has(Number(k.id)))) {
        const data = { nama: source.nama, strainId: Number(source.strain_id) };
        const { id } = (await tx.kandang.findFirst({ where: data })) ?? (await tx.kandang.create({ data }));
        kandangIds.set(Number(source.id), id);
        for (const flock of flocks.filter((f) => f.kandang_id === source.id)) {
          const where = { kandangId: id, nama: flock.nama };
          const target = (await tx.flock.findFirst({ where })) ?? (await tx.flock.create({ data: where }));
          flockIds.set(Number(flock.id), target.id);
        }
      }

      const jenisIds = new Map<number, number>();
      for (const { id, nama } of jenis) {
        jenisIds.set(Number(id), (await tx.jenisTreatment.upsert({ where: { nama }, create: { nama }, update: {} })).id);
      }
      const metodeIds = new Map<number, number>();
      for (const { id, nama } of metode) {
        metodeIds.set(Number(id), (await tx.metodeTreatment.upsert({ where: { nama }, create: { nama }, update: {} })).id);
      }

      const localUsers = new Map((await tx.user.findMany({ select: { id: true, email: true } })).map((u) => [u.email, u.id]));
      const userIds = new Map(users.map((u) => [Number(u.id), localUsers.get(u.email)]));
      const userId = (id: Id | null) => (id === null ? null : (userIds.get(Number(id)) ?? null));

      const count = { kandang: kandangIds.size, header: 0, jadwal: 0, jadwalFlock: 0, skippedHeader: 0 };
      for (const header of headers) {
        const where = { kandangId: need(kandangIds, header.kandang_id, "Kandang"), tanggal: new Date(header.tanggal) };
        if (await tx.treatment.findFirst({ where })) {
          count.skippedHeader += 1;
          continue;
        }
        const tasks = jadwal.filter((j) => j.treatment_id === header.id);
        const { id: treatmentId } = await tx.treatment.create({
          data: { ...where, userCreatorId: userId(header.user_creator_id), ...stamps(header) },
        });
        count.header += 1;

        for (const task of tasks) {
          const links = jadwalFlocks.filter((f) => f.treatment_jadwal_id === task.id);
          await tx.treatmentJadwal.create({
            data: {
              treatmentId,
              jenisTreatmentId: need(jenisIds, task.jenis_treatment_id, "Jenis treatment"),
              metodeTreatmentId: need(metodeIds, task.metode_treatment_id, "Metode treatment"),
              merkOvk: task.merk_ovk,
              area: task.area,
              dosis: task.dosis,
              waktu: time(task.waktu)!,
              executedAt: time(task.executed_at),
              executedById: userId(task.executed_by),
              cancelledAt: task.cancelled_at,
              cancelledById: userId(task.cancelled_by),
              alasanBatal: task.alasan_batal,
              ...stamps(task),
              flocks: {
                create: links.map((link) => ({
                  flockId: need(flockIds, link.flock_id, "Flock"),
                  executedAt: time(link.executed_at),
                  executedById: userId(link.executed_by),
                  ...stamps(link),
                })),
              },
            },
          });
          count.jadwal += 1;
          count.jadwalFlock += links.length;
        }
      }
      return count;
    },
    { timeout: 120_000 },
  );

  console.log("Imported from SPMS:", summary);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
