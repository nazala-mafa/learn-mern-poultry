import { PERMISSIONS, PERMISSION_LIST, type PermissionCode, type PermissionDef } from "./permissions.js";

/**
 * Role mapper — the single source of truth for roles and their permissions.
 *
 * The `roles` and `roles_permissions` tables mirror this object (synced by `pnpm db:seed`).
 * Rules:
 *  - `id` is permanent: never change or reuse an id, only append new ones.
 *  - Change what a role can do by editing its `permissions`, then run `pnpm db:seed`.
 */
export type RoleDef = {
  id: number;
  code: string;
  name: string;
  description?: string;
  permissions: readonly PermissionDef[];
};

export const ROLES = {
  ADMIN: {
    id: 1,
    code: "admin",
    name: "Administrator",
    description: "Full access to every feature",
    permissions: PERMISSION_LIST,
  },
  MANAGER: {
    id: 2,
    code: "manager",
    name: "Farm Manager",
    description: "Manages farm staff and data",
    permissions: [
      PERMISSIONS.USER_READ,
      PERMISSIONS.USER_CREATE,
      PERMISSIONS.USER_UPDATE,
      PERMISSIONS.ROLE_READ,
      PERMISSIONS.UPLOAD_CREATE,
      PERMISSIONS.KANDANG_READ,
      PERMISSIONS.KANDANG_CREATE,
      PERMISSIONS.KANDANG_UPDATE,
      PERMISSIONS.KANDANG_DELETE,
      PERMISSIONS.MASTER_READ,
      PERMISSIONS.MASTER_CREATE,
      PERMISSIONS.MASTER_UPDATE,
      PERMISSIONS.MASTER_DELETE,
      PERMISSIONS.TREATMENT_READ,
      PERMISSIONS.TREATMENT_CREATE,
      PERMISSIONS.TREATMENT_UPDATE,
      PERMISSIONS.TREATMENT_DELETE,
      PERMISSIONS.PAKAN_READ,
      PERMISSIONS.PAKAN_CREATE,
      PERMISSIONS.PAKAN_UPDATE,
      PERMISSIONS.PAKAN_DELETE,
      PERMISSIONS.TELUR_READ,
      PERMISSIONS.TELUR_CREATE,
      PERMISSIONS.TELUR_UPDATE,
      PERMISSIONS.TELUR_DELETE,
      PERMISSIONS.POPULASI_READ,
      PERMISSIONS.POPULASI_CREATE,
      PERMISSIONS.POPULASI_UPDATE,
      PERMISSIONS.POPULASI_DELETE,
      PERMISSIONS.SAMPLING_READ,
      PERMISSIONS.SAMPLING_CREATE,
      PERMISSIONS.SAMPLING_UPDATE,
      PERMISSIONS.SAMPLING_DELETE,
    ],
  },
  STAFF: {
    id: 3,
    code: "staff",
    name: "Farm Staff",
    description: "Day-to-day farm operations",
    permissions: [PERMISSIONS.USER_READ, PERMISSIONS.UPLOAD_CREATE, PERMISSIONS.KANDANG_READ, PERMISSIONS.MASTER_READ, PERMISSIONS.TREATMENT_READ, PERMISSIONS.TREATMENT_UPDATE,
      PERMISSIONS.PAKAN_READ, PERMISSIONS.PAKAN_CREATE, PERMISSIONS.PAKAN_UPDATE,
      PERMISSIONS.TELUR_READ, PERMISSIONS.TELUR_CREATE, PERMISSIONS.TELUR_UPDATE,
      PERMISSIONS.POPULASI_READ, PERMISSIONS.POPULASI_CREATE, PERMISSIONS.POPULASI_UPDATE,
      PERMISSIONS.SAMPLING_READ, PERMISSIONS.SAMPLING_CREATE, PERMISSIONS.SAMPLING_UPDATE],
  },
} as const satisfies Record<string, RoleDef>;

export type RoleKey = keyof typeof ROLES;
export type RoleCode = (typeof ROLES)[RoleKey]["code"];

export const ROLE_LIST: readonly RoleDef[] = Object.values(ROLES);
export const ROLE_CODES = ROLE_LIST.map((r) => r.code) as [RoleCode, ...RoleCode[]];

const byId = new Map(ROLE_LIST.map((r) => [r.id, r]));
const byCode = new Map(ROLE_LIST.map((r) => [r.code, r]));

export const roleById = (id: number) => byId.get(id);
export const roleByCode = (code: string) => byCode.get(code);

/** Union of the permission codes granted by the given role ids (unknown ids are ignored). */
export function permissionsOfRoles(roleIds: Iterable<number>): PermissionCode[] {
  const codes = new Set<PermissionCode>();
  for (const id of roleIds) {
    for (const p of roleById(id)?.permissions ?? []) codes.add(p.code as PermissionCode);
  }
  return [...codes].sort();
}
