import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { roleByCode, permissionsOfRoles } from "../constants/roles.js";
import { toUserDto, userInclude } from "../mappers/user.js";
import { createUserSchema, updateUserSchema, userIdParamSchema } from "../schemas/user.js";

const hashPassword = (password: string) => bcrypt.hash(password, 10);

/** Role codes -> `users_roles` rows, resolved through the role mapper (no DB lookup). */
const toRoleLinks = (codes: string[]) =>
  [...new Set(codes)].map((code) => ({ roleId: roleByCode(code)!.id }));

export const usersRouter = Router();

// List
usersRouter.get("/", async (_req, res) => {
  const users = await prisma.user.findMany({ orderBy: { id: "desc" }, include: userInclude });
  res.json(users.map(toUserDto));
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
