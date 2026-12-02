import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { toListResponse, toPageArgs } from "../lib/list.js";
import { ROLE_LIST, roleByCode, permissionsOfRoles } from "../constants/roles.js";
import { toUserDto, userInclude } from "../mappers/user.js";
import { createUserSchema, updateUserSchema, userIdParamSchema, userListQuerySchema, type UserSummary } from "../schemas/user.js";

const hashPassword = (password: string) => bcrypt.hash(password, 10);

/** Role codes -> `users_roles` rows, resolved through the role mapper (no DB lookup). */
const toRoleLinks = (codes: string[]) =>
  [...new Set(codes)].map((code) => ({ roleId: roleByCode(code)!.id }));

const getUserSummary = async (): Promise<UserSummary> => {
  const [total, withoutRole, roleCounts] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { roles: { none: {} } } }),
    prisma.userRole.groupBy({ by: ["roleId"], _count: { _all: true } }),
  ]);
  const counts = new Map(roleCounts.map((r) => [r.roleId, r._count._all]));
  return {
    total,
    withoutRole,
    byRole: ROLE_LIST.map(({ id, code, name }) => ({
      id,
      code: code as UserSummary["byRole"][number]["code"],
      name,
      count: counts.get(id) ?? 0,
    })),
  };
};

export const usersRouter = Router();

// List
usersRouter.get("/", async (req, res) => {
  const query = userListQuerySchema.parse(req.query);
  const { search, role, sort, order } = query;
  const where = {
    ...(search && { OR: [{ name: { contains: search } }, { email: { contains: search } }] }),
    ...(role && { roles: { some: { roleId: roleByCode(role)!.id } } }),
  };
  const [users, total, summary] = await Promise.all([
    prisma.user.findMany({
      where,
      // `id` breaks ties so items do not move between pages.
      orderBy: sort ? [{ [sort]: order }, { id: "desc" as const }] : { id: "desc" },
      include: userInclude,
      ...toPageArgs(query),
    }),
    prisma.user.count({ where }),
    getUserSummary(),
  ]);
  res.json(toListResponse(users.map(toUserDto), total, query, summary));
});

// Create
usersRouter.post("/", async (req, res) => {
  const { password, roles = [], ...data } = createUserSchema.parse(req.body);
  const user = await prisma.user.create({
    data: {
      ...data,
      password: await hashPassword(password),
      roles: { create: toRoleLinks(roles) },
    },
    include: userInclude,
  });
  res.status(201).json(toUserDto(user));
});

// Read one
usersRouter.get("/:id", async (req, res) => {
  const { id } = userIdParamSchema.parse(req.params);
  const user = await prisma.user.findUnique({ where: { id }, include: userInclude });
  if (!user) {
    res.status(404).json({ message: `User ${id} not found` });
    return;
  }
  res.json(toUserDto(user));
});

// Effective permissions (union of all the user's roles)
usersRouter.get("/:id/permissions", async (req, res) => {
  const { id } = userIdParamSchema.parse(req.params);
  const user = await prisma.user.findUnique({ where: { id }, select: userInclude });
  if (!user) {
    res.status(404).json({ message: `User ${id} not found` });
    return;
  }
  res.json(permissionsOfRoles(user.roles.map((r) => r.roleId)));
});

// Update (partial)
usersRouter.patch("/:id", async (req, res) => {
  const { id } = userIdParamSchema.parse(req.params);
  const { password, roles, ...data } = updateUserSchema.parse(req.body);
  const user = await prisma.user.update({
    where: { id },
    data: {
      ...data,
      ...(password && { password: await hashPassword(password) }),
      ...(roles && { roles: { deleteMany: {}, create: toRoleLinks(roles) } }),
    },
    include: userInclude,
  });
  res.json(toUserDto(user));
});

// Delete
usersRouter.delete("/:id", async (req, res) => {
  const { id } = userIdParamSchema.parse(req.params);
  await prisma.user.delete({ where: { id } });
  res.status(204).end();
});
