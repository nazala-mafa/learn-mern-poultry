import { z } from "zod";

export const createUserSchema = z
  .object({
    email: z.email().meta({ example: "farmer@example.com" }),
    name: z.string().min(1).optional().meta({ example: "Budi Santoso" }),
  })
  .meta({ id: "CreateUserInput" });

export const userSchema = z
  .object({
    id: z.int().meta({ example: 1 }),
    email: z.email().meta({ example: "farmer@example.com" }),
    name: z.string().nullable().meta({ example: "Budi Santoso" }),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({ id: "User" });

export type CreateUserInput = z.infer<typeof createUserSchema>;
