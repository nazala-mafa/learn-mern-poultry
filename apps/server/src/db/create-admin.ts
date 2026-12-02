/**
 * Creates an administrator, or gives an existing user the admin role and a new password:
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=... pnpm --filter server db:create-admin
 * Run `pnpm db:seed` first so the roles exist.
 */
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ROLES } from "../constants/roles.js";
import { prisma } from "../lib/prisma.js";

const { ADMIN_EMAIL: email, ADMIN_PASSWORD } = z
  .object({ ADMIN_EMAIL: z.email(), ADMIN_PASSWORD: z.string().min(8).max(72) })
  .parse(process.env);

const password = await bcrypt.hash(ADMIN_PASSWORD, 10);
const roleId = ROLES.ADMIN.id;
const user = await prisma.user.upsert({
  where: { email },
  create: { email, name: "Administrator", password },
  update: { password },
});
await prisma.userRole.upsert({
  where: { userId_roleId: { userId: user.id, roleId } },
  create: { userId: user.id, roleId },
  update: {},
});
console.log(`${email} is now an administrator.`);
await prisma.$disconnect();
