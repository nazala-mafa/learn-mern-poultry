import type { PermissionDef } from "../constants/permissions.js";
import { roleById, type RoleDef } from "../constants/roles.js";

/** Mapper -> API shapes for the static role/permission data. */
export const toPermissionDto = (p: PermissionDef) => ({
  id: p.id,
  code: p.code,
  name: p.name,
  group: p.group,
  description: p.description ?? null,
});

export const toRoleSummaryDto = (r: RoleDef) => ({ id: r.id, code: r.code, name: r.name });

export const toRoleDto = (r: RoleDef) => ({
  ...toRoleSummaryDto(r),
  description: r.description ?? null,
  permissions: r.permissions.map((p) => p.code),
});

/** Resolve `users_roles.role_id` values to role summaries via the mapper (no DB join needed). */
export const roleIdsToDtos = (roleIds: number[]) =>
  roleIds.flatMap((id) => {
    const role = roleById(id);
    return role ? [toRoleSummaryDto(role)] : [];
  });
