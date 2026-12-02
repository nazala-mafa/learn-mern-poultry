import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { env } from "../config/env.js";
import {
  createUserSchema,
  updateUserSchema,
  userIdParamSchema,
  userSchema,
  userSummarySchema,
  userListQuerySchema,
} from "../schemas/user.js";
import { listResponseSchema } from "../schemas/list.js";
import { uploadSchema } from "../schemas/upload.js";
import {
  permissionCodeSchema,
  permissionSchema,
  roleCodeParamSchema,
  roleListQuerySchema,
  roleListSummarySchema,
  roleSchema,
} from "../schemas/role.js";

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
  description: "Returns every user unless `page` or `perPage` is sent.",
  request: { query: userListQuerySchema },
  responses: {
    200: json(listResponseSchema(userSchema, userSummarySchema), "List of users"),
    400: json(errorSchema, "Invalid query"),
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
    409: json(errorSchema, "Email already in use"),
  },
});

registry.registerPath({
  method: "get",
  path: "/users/{id}",
  tags: ["Users"],
  summary: "Get a user by id",
  request: { params: userIdParamSchema },
  responses: {
    200: json(userSchema, "The user"),
    400: json(errorSchema, "Invalid id"),
    404: json(errorSchema, "User not found"),
  },
});

registry.registerPath({
  method: "get",
  path: "/users/{id}/permissions",
  tags: ["Users"],
  summary: "Get a user's effective permission codes (union of all their roles)",
  request: { params: userIdParamSchema },
  responses: {
    200: json(z.array(permissionCodeSchema), "Permission codes"),
    400: json(errorSchema, "Invalid id"),
    404: json(errorSchema, "User not found"),
  },
});

registry.registerPath({
  method: "patch",
  path: "/users/{id}",
  tags: ["Users"],
  summary: "Update a user (partial; password is re-hashed if sent)",
  request: {
    params: userIdParamSchema,
    body: { required: true, content: { "application/json": { schema: updateUserSchema } } },
  },
  responses: {
    200: json(userSchema, "User updated"),
    400: json(errorSchema, "Validation error"),
    404: json(errorSchema, "User not found"),
    409: json(errorSchema, "Email already in use"),
  },
});

registry.registerPath({
  method: "delete",
  path: "/users/{id}",
  tags: ["Users"],
  summary: "Delete a user",
  request: { params: userIdParamSchema },
  responses: {
    204: { description: "User deleted" },
    400: json(errorSchema, "Invalid id"),
    404: json(errorSchema, "User not found"),
  },
});

registry.registerPath({
  method: "post",
  path: "/uploads",
  tags: ["Uploads"],
  summary: "Upload a single file (jpeg, png, webp, gif, pdf)",
  description: `Generic upload endpoint used by every feature. Max ${env.UPLOAD_MAX_SIZE_MB} MB. Use the returned \`uri\` (e.g. as a user's \`avatarUri\`); the file is served at that path.`,
  request: {
    body: {
      required: true,
      content: {
        "multipart/form-data": {
          schema: z.object({ file: z.string().meta({ format: "binary" }) }),
        },
      },
    },
  },
  responses: {
    201: json(uploadSchema, "File stored"),
    400: json(errorSchema, "Missing file"),
    413: json(errorSchema, "File too large"),
    415: json(errorSchema, "Unsupported file type"),
  },
});

registry.registerPath({
  method: "get",
  path: "/roles",
  tags: ["Roles & Permissions"],
  summary: "List roles with their permission codes (static data)",
  description: "Returns every role unless `page` or `perPage` is sent.",
  request: { query: roleListQuerySchema },
  responses: {
    200: json(listResponseSchema(roleSchema, roleListSummarySchema), "List of roles"),
    400: json(errorSchema, "Invalid query"),
  },
});

registry.registerPath({
  method: "get",
  path: "/roles/{code}",
  tags: ["Roles & Permissions"],
  summary: "Get a role by code",
  request: { params: roleCodeParamSchema },
  responses: {
    200: json(roleSchema, "The role"),
    400: json(errorSchema, "Unknown role code"),
  },
});

registry.registerPath({
  method: "get",
  path: "/permissions",
  tags: ["Roles & Permissions"],
  summary: "List every permission in the app (static data)",
  responses: {
    200: json(z.array(permissionSchema), "List of permissions"),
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
