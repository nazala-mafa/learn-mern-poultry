import { z } from "zod";
import { listQuerySchema } from "./list.js";
import { roleCodeSchema, roleSummarySchema } from "./role.js";

export const createUserSchema = z
  .object({
    email: z.email().meta({ example: "farmer@example.com" }),
    name: z.string().min(1).optional().meta({ example: "Budi Santoso" }),
    password: z.string().min(8).max(72).meta({ example: "rahasia123" }),
    avatarUri: z
      .string()
      .max(500)
      .optional()
      .meta({
        example: "/api/uploads/1764606000000-3f9a1c.png",
        description: "URI returned by POST /uploads",
      }),
    roles: z
      .array(roleCodeSchema)
      .optional()
      .meta({ example: ["staff"], description: "Role codes to assign (see GET /roles)" }),
  })
  .meta({ id: "CreateUserInput" });

export const updateUserSchema = z
  .object({
    email: z.email().meta({ example: "farmer@example.com" }),
    name: z.string().min(1).nullable().meta({ example: "Budi Santoso", description: "null clears it" }),
    password: z.string().min(8).max(72).meta({ example: "rahasiaBaru123" }),
    avatarUri: z
      .string()
      .max(500)
      .nullable()
      .meta({ example: "/api/uploads/1764606000000-3f9a1c.png", description: "null removes the avatar" }),
    roles: z
      .array(roleCodeSchema)
      .meta({ example: ["manager"], description: "Replaces all of the user's roles; [] removes them" }),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: "Provide at least one field to update" })
  .meta({ id: "UpdateUserInput" });

export const userIdParamSchema = z.object({
  id: z.coerce.number().int().positive().meta({ example: 1 }),
});

export const userSchema = z
  .object({
    id: z.int().meta({ example: 1 }),
    email: z.email().meta({ example: "farmer@example.com" }),
    name: z.string().nullable().meta({ example: "Budi Santoso" }),
    avatarUri: z.string().nullable().meta({ example: "/api/uploads/1764606000000-3f9a1c.png" }),
    roles: z.array(roleSummarySchema),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({ id: "User" });

export const userListQuerySchema = listQuerySchema.extend({
  sort: z.enum(["name", "email", "createdAt"]).optional().meta({ description: "Default: newest first" }),
  role: roleCodeSchema.optional(),
});

export const userSummarySchema = z
  .object({
    total: z.int().meta({ example: 42 }),
    withoutRole: z.int().meta({ example: 3 }),
    byRole: z.array(roleSummarySchema.extend({ count: z.int().meta({ example: 12 }) })),
  })
  .meta({ id: "UserSummary", description: "Counted over all users, not only the current page" });

export type UserSummary = z.infer<typeof userSummarySchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
