import { useAuth } from "@/lib/queries";

/** Mirrors the codes in apps/server/src/constants/permissions.ts. */
export type PermissionCode =
  | `user.${"read" | "create" | "update" | "delete" | "assign_role" | "impersonate"}`
  | "role.read"
  | "upload.create"
  | `${"kandang" | "master" | "treatment" | "pakan" | "telur" | "populasi" | "sampling"}.${"read" | "create" | "update" | "delete"}`;

/**
 * `can("user.create")` for the logged in account. This only decides what to show:
 * the server checks every request itself.
 */
export function useCan() {
  const permissions = useAuth().data?.permissions;
  return (code: PermissionCode) => permissions?.includes(code) ?? false;
}
