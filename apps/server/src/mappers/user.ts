import type { User } from "../generated/prisma/client.js";
import { roleIdsToDtos } from "./role.js";

/** Prisma `include` that every user query should use so `toUserDto` can resolve roles. */
export const userInclude = { roles: { select: { roleId: true } } } as const;

type UserWithRoleIds = Omit<User, "password"> & { roles: { roleId: number }[] };

export const toUserDto = ({ roles, ...user }: UserWithRoleIds) => ({
  ...user,
  roles: roleIdsToDtos(roles.map((r) => r.roleId)),
});
