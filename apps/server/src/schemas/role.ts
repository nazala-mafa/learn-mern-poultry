import { z } from "zod";
import { PERMISSION_CODES } from "../constants/permissions.js";
import { ROLE_CODES } from "../constants/roles.js";

export const roleCodeSchema = z.enum(ROLE_CODES).meta({ id: "RoleCode", example: "staff" });
export const permissionCodeSchema = z
  .enum(PERMISSION_CODES)
  .meta({ id: "PermissionCode", example: "user.read" });

export const permissionSchema = z
  .object({
    id: z.int().meta({ example: 1 }),
    code: permissionCodeSchema,
    name: z.string().meta({ example: "View users" }),
    group: z.string().meta({ example: "User" }),
    description: z.string().nullable(),
  })
  .meta({ id: "Permission" });

export const roleSummarySchema = z
  .object({
    id: z.int().meta({ example: 3 }),
    code: roleCodeSchema,
    name: z.string().meta({ example: "Farm Staff" }),
  })
  .meta({ id: "RoleSummary" });

export const roleSchema = roleSummarySchema
  .extend({
    description: z.string().nullable(),
    permissions: z.array(permissionCodeSchema),
  })
  .meta({ id: "Role" });

export const roleCodeParamSchema = z.object({ code: roleCodeSchema });
