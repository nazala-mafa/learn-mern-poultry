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
