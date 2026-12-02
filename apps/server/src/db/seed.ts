/**
 * Syncs the static role/permission mappers into the database:
 *   permissions        <- src/constants/permissions.ts
 *   roles              <- src/constants/roles.ts
 *   roles_permissions  <- ROLES[*].permissions
 *
 * Idempotent: safe to run any number of times (`pnpm db:seed`, also run by `prisma migrate reset`).
 * Rows missing from the mappers are deleted. Deleting a role that is still assigned
 * to a user fails on purpose (FK RESTRICT) — reassign those users first.
 */
import { prisma } from "../lib/prisma.js";
import { PERMISSION_LIST } from "../constants/permissions.js";
import { ROLE_LIST } from "../constants/roles.js";

async function syncStaticData() {
  const permissionIds = PERMISSION_LIST.map((p) => p.id);
  const roleIds = ROLE_LIST.map((r) => r.id);
  const rolePermissions = ROLE_LIST.flatMap((r) =>
    r.permissions.map((p) => ({ roleId: r.id, permissionId: p.id })),
  );

  await prisma.$transaction(async (tx) => {
    for (const { id, ...data } of PERMISSION_LIST) {
      const row = { ...data, description: data.description ?? null };
      await tx.permission.upsert({ where: { id }, create: { id, ...row }, update: row });
    }
    await tx.permission.deleteMany({ where: { id: { notIn: permissionIds } } });

    for (const { id, permissions: _, ...data } of ROLE_LIST) {
      const row = { ...data, description: data.description ?? null };
      await tx.role.upsert({ where: { id }, create: { id, ...row }, update: row });
    }
    await tx.role.deleteMany({ where: { id: { notIn: roleIds } } });

    // Replace the role -> permission mapping with exactly what the mapper says.
    await tx.rolePermission.deleteMany({
      where: rolePermissions.length
        ? {
            NOT: {
              OR: rolePermissions.map((rp) => ({ roleId: rp.roleId, permissionId: rp.permissionId })),
            },
          }
        : {},
    });
    if (rolePermissions.length) {
      await tx.rolePermission.createMany({ data: rolePermissions, skipDuplicates: true });
    }
  });

  console.log(
    `Synced ${PERMISSION_LIST.length} permissions, ${ROLE_LIST.length} roles, ${rolePermissions.length} role-permission links.`,
  );
}

syncStaticData()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
