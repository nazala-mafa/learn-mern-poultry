import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { env } from "../config/env.js";
import { createUserSchema, userSchema } from "../schemas/user.js";

const registry = new OpenAPIRegistry();

const errorSchema = z
  .object({
    message: z.string(),
    issues: z.array(z.record(z.string(), z.unknown())).optional(),
  })
  .meta({ id: "Error" });

const healthSchema = z
  .object({
    status: z.literal("ok"),
    db: z.literal("connected"),
    time: z.iso.datetime(),
  })
  .meta({ id: "Health" });

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  description,
  content: { "application/json": { schema } },
});

registry.registerPath({
  method: "get",
  path: "/health",
  tags: ["Health"],
  summary: "Health check (server + database)",
  responses: {
    200: json(healthSchema, "Server and database are reachable"),
    500: json(errorSchema, "Database unreachable"),
  },
});

registry.registerPath({
  method: "get",
  path: "/users",
  tags: ["Users"],
  summary: "List users (newest first)",
  responses: {
    200: json(z.array(userSchema), "List of users"),
  },
});

registry.registerPath({
  method: "post",
  path: "/users",
  tags: ["Users"],
  summary: "Create a user",
  request: {
    body: { required: true, content: { "application/json": { schema: createUserSchema } } },
  },
  responses: {
    201: json(userSchema, "User created"),
    400: json(errorSchema, "Validation error"),
    500: json(errorSchema, "Internal error (e.g. duplicate email)"),
  },
});

export const openApiDocument = new OpenApiGeneratorV31(registry.definitions).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "MERN Poultry API",
    version: "0.1.0",
    description: "REST API for the MERN Poultry app.",
  },
  servers: [{ url: `http://localhost:${env.PORT}/api`, description: "Local" }],
});
