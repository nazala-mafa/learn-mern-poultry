import { z } from "zod";
import { permissionCodeSchema } from "./role.js";
import { userSchema } from "./user.js";

export const loginSchema = z
  .object({
    email: z.email().meta({ example: "admin@example.com" }),
    password: z.string().min(1).max(72).meta({ example: "rahasia123" }),
  })
  .meta({ id: "LoginInput" });

export const authSchema = z
  .object({
    user: userSchema,
    permissions: z.array(permissionCodeSchema),
    impersonator: userSchema.nullable().meta({ description: "The real account while impersonating" }),
  })
  .meta({ id: "Auth" });

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(100).nullable().meta({ example: "Budi Santoso", description: "null clears it" }),
    avatarUri: z
      .string()
      .max(500)
      .startsWith("/api/uploads/")
      .nullable()
      .meta({ description: "URI returned by POST /uploads; null removes the avatar" }),
    currentPassword: z.string().min(1).max(72).meta({ description: "Required to set `password`" }),
    password: z.string().min(8).max(72).meta({ example: "rahasiaBaru123" }),
  })
  .partial()
  .refine((v) => !v.password || v.currentPassword, { path: ["currentPassword"], message: "Current password is required" })
  .meta({ id: "UpdateProfileInput" });
