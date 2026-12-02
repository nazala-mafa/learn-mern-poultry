import { requirePermission } from "../middlewares/auth.js";
import { Router } from "express";
import { PERMISSION_LIST } from "../constants/permissions.js";
import { ROLE_LIST, roleByCode, type RoleDef } from "../constants/roles.js";
import { toListResponse, toPageArgs } from "../lib/list.js";
import { toPermissionDto, toRoleDto } from "../mappers/role.js";
import { roleCodeParamSchema, roleListQuerySchema, type RoleListSummary } from "../schemas/role.js";

// Roles & permissions are static data: served straight from the mappers (read-only).

const sortValue = {
  name: (r: RoleDef) => r.name,
  code: (r: RoleDef) => r.code,
  permissionCount: (r: RoleDef) => r.permissions.length,
};

export const rolesRouter = Router();

// List (searched, filtered, sorted and paged in memory)
rolesRouter.get("/", requirePermission("role.read"), (req, res) => {
  const query = roleListQuerySchema.parse(req.query);
  const { permission, sort, order } = query;
  const search = query.search?.toLowerCase();

  const roles = ROLE_LIST.filter(
    (r) =>
      (!search || [r.name, r.code, r.description].some((v) => v?.toLowerCase().includes(search))) &&
      (!permission || r.permissions.some((p) => p.code === permission)),
  );
  if (sort) {
    const value = sortValue[sort];
    const direction = order === "desc" ? -1 : 1;
    // `id` breaks ties so items do not move between pages.
    roles.sort((a, b) => {
      const [x, y] = [value(a), value(b)];
      return (x < y ? -1 : x > y ? 1 : a.id - b.id) * direction;
    });
  }

  const { skip = 0, take } = toPageArgs(query);
  const page = roles.slice(skip, take === undefined ? undefined : skip + take);
  const summary: RoleListSummary = { total: ROLE_LIST.length, totalPermissions: PERMISSION_LIST.length };
  res.json(toListResponse(page.map(toRoleDto), roles.length, query, summary));
});

rolesRouter.get("/:code", requirePermission("role.read"), (req, res) => {
  const { code } = roleCodeParamSchema.parse(req.params);
  res.json(toRoleDto(roleByCode(code)!));
});

export const permissionsRouter = Router();

permissionsRouter.get("/", requirePermission("role.read"), (_req, res) => {
  res.json(PERMISSION_LIST.map(toPermissionDto));
});
