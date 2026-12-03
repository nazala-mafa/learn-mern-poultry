/**
 * Permission mapper — the single source of truth for every permission in the app.
 *
 * The `permissions` table is a mirror of this object (synced by `pnpm db:seed`).
 * Rules:
 *  - `id` is permanent: never change or reuse an id, only append new ones.
 *  - `code` is what the code checks against (e.g. `requirePermission("user.read")`).
 *  - To remove a permission, delete its entry; the seed removes the DB row too.
 */
export type PermissionDef = {
  id: number;
  code: string;
  name: string;
  group: string;
  description?: string;
};

export const PERMISSIONS = {
  // Users
  USER_READ: { id: 1, code: "user.read", name: "View users", group: "User" },
  USER_CREATE: { id: 2, code: "user.create", name: "Create users", group: "User" },
  USER_UPDATE: { id: 3, code: "user.update", name: "Update users", group: "User" },
  USER_DELETE: { id: 4, code: "user.delete", name: "Delete users", group: "User" },
  USER_ASSIGN_ROLE: {
    id: 5,
    code: "user.assign_role",
    name: "Assign roles to users",
    group: "User",
  },
  USER_IMPERSONATE: { id: 6, code: "user.impersonate", name: "Impersonate users", group: "User" },

  // Roles & permissions (read-only: they are static data)
  ROLE_READ: { id: 10, code: "role.read", name: "View roles & permissions", group: "Role" },

  // Uploads
  UPLOAD_CREATE: { id: 20, code: "upload.create", name: "Upload files", group: "Upload" },

  // Kandang (including its flocks and pipa)
  KANDANG_READ: { id: 30, code: "kandang.read", name: "View kandang", group: "Kandang" },
  KANDANG_CREATE: { id: 31, code: "kandang.create", name: "Create kandang", group: "Kandang" },
  KANDANG_UPDATE: { id: 32, code: "kandang.update", name: "Update kandang", group: "Kandang" },
  KANDANG_DELETE: { id: 33, code: "kandang.delete", name: "Delete kandang & pipa", group: "Kandang" },

  // Master data: jenis pakan, jenis & metode treatment, customer ayam afkir
  MASTER_READ: { id: 40, code: "master.read", name: "View master data", group: "Master Data" },
  MASTER_CREATE: { id: 41, code: "master.create", name: "Create master data", group: "Master Data" },
  MASTER_UPDATE: { id: 42, code: "master.update", name: "Update master data", group: "Master Data" },
  MASTER_DELETE: { id: 43, code: "master.delete", name: "Delete master data", group: "Master Data" },

  // Treatment schedule and execution
  TREATMENT_READ: { id: 50, code: "treatment.read", name: "View treatments", group: "Treatment" },
  TREATMENT_CREATE: { id: 51, code: "treatment.create", name: "Create treatments", group: "Treatment" },
  TREATMENT_UPDATE: { id: 52, code: "treatment.update", name: "Update treatments", group: "Treatment" },
  TREATMENT_DELETE: { id: 53, code: "treatment.delete", name: "Delete treatments", group: "Treatment" },

  // Feed calculation, feeding and leftover
  PAKAN_READ: { id: 60, code: "pakan.read", name: "View pemberian pakan", group: "Pemberian Pakan" },
  PAKAN_CREATE: { id: 61, code: "pakan.create", name: "Create pemberian pakan", group: "Pemberian Pakan" },
  PAKAN_UPDATE: { id: 62, code: "pakan.update", name: "Update pemberian pakan", group: "Pemberian Pakan" },
  PAKAN_DELETE: { id: 63, code: "pakan.delete", name: "Delete pemberian pakan", group: "Pemberian Pakan" },

  // Egg production
  TELUR_READ: { id: 70, code: "telur.read", name: "View produksi telur", group: "Produksi Telur" },
  TELUR_CREATE: { id: 71, code: "telur.create", name: "Create produksi telur", group: "Produksi Telur" },
  TELUR_UPDATE: { id: 72, code: "telur.update", name: "Update produksi telur", group: "Produksi Telur" },
  TELUR_DELETE: { id: 73, code: "telur.delete", name: "Delete produksi telur", group: "Produksi Telur" },

  // Pengadaan, populasi, afkir and karantina ayam
  POPULASI_READ: { id: 80, code: "populasi.read", name: "View populasi ayam", group: "Populasi Ayam" },
  POPULASI_CREATE: { id: 81, code: "populasi.create", name: "Create populasi ayam", group: "Populasi Ayam" },
  POPULASI_UPDATE: { id: 82, code: "populasi.update", name: "Update populasi ayam", group: "Populasi Ayam" },
  POPULASI_DELETE: { id: 83, code: "populasi.delete", name: "Delete populasi ayam", group: "Populasi Ayam" },

  // Body weight sampling
  SAMPLING_READ: { id: 90, code: "sampling.read", name: "View sampling bobot", group: "Sampling Bobot Ayam" },
  SAMPLING_CREATE: { id: 91, code: "sampling.create", name: "Create sampling bobot", group: "Sampling Bobot Ayam" },
  SAMPLING_UPDATE: { id: 92, code: "sampling.update", name: "Update sampling bobot", group: "Sampling Bobot Ayam" },
  SAMPLING_DELETE: { id: 93, code: "sampling.delete", name: "Delete sampling bobot", group: "Sampling Bobot Ayam" },
} as const satisfies Record<string, PermissionDef>;

export type PermissionKey = keyof typeof PERMISSIONS;
export type PermissionCode = (typeof PERMISSIONS)[PermissionKey]["code"];

export const PERMISSION_LIST: readonly PermissionDef[] = Object.values(PERMISSIONS);
export const PERMISSION_CODES = PERMISSION_LIST.map((p) => p.code) as [
  PermissionCode,
  ...PermissionCode[],
];

const byId = new Map(PERMISSION_LIST.map((p) => [p.id, p]));
const byCode = new Map(PERMISSION_LIST.map((p) => [p.code, p]));

export const permissionById = (id: number) => byId.get(id);
export const permissionByCode = (code: string) => byCode.get(code);
