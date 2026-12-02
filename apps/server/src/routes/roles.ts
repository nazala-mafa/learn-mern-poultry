import { Router } from "express";
import { PERMISSION_LIST } from "../constants/permissions.js";
import { ROLE_LIST, roleByCode } from "../constants/roles.js";
import { toPermissionDto, toRoleDto } from "../mappers/role.js";
import { roleCodeParamSchema } from "../schemas/role.js";

// Roles & permissions are static data: served straight from the mappers (read-only).

export const rolesRouter = Router();

rolesRouter.get("/", (_req, res) => {
  res.json(ROLE_LIST.map(toRoleDto));
});

rolesRouter.get("/:code", (req, res) => {
  const { code } = roleCodeParamSchema.parse(req.params);
  res.json(toRoleDto(roleByCode(code)!));
});

export const permissionsRouter = Router();

permissionsRouter.get("/", (_req, res) => {
  res.json(PERMISSION_LIST.map(toPermissionDto));
});
