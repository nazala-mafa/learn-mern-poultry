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
import {
  createKandangSchema,
  flockDetailSchema,
  flockInputSchema,
  flockParamSchema,
  idParamSchema,
  kandangDeleteImpactSchema,
  kandangDetailSchema,
  kandangListQuerySchema,
  kandangListSummarySchema,
  kandangSchema,
  pipaInputSchema,
  pipaParamSchema,
  updateKandangSchema,
} from "../schemas/master-kandang/kandang.js";
import { dashboardKandangQuerySchema, dashboardKandangSchema } from "../schemas/dashboard.js";
import { authSchema, loginSchema, updateProfileSchema } from "../schemas/auth.js";
import { listResponseSchema } from "../schemas/list.js";
import {
  customerInputSchema,
  customerListQuerySchema,
  customerListSummarySchema,
  customerSchema,
  jenisTreatmentInputSchema,
  jenisTreatmentSchema,
  masterIdParamSchema,
  masterInputSchema,
  masterListQuerySchema,
  masterListSummarySchema,
  masterSchema,
} from "../schemas/master-kandang/master.js";
import {
  treatmentBulanSchema,
  treatmentInputSchema,
  treatmentListQuerySchema,
  treatmentListSummarySchema,
  treatmentMonthParamSchema,
  treatmentMonthSchema,
  treatmentSchema,
  treatmentStatusSchema,
  treatmentIdParamSchema,
} from "../schemas/treatment.js";
import {
  duplicatePakanSchema,
  pakanDetailSchema,
  pakanDraftQuerySchema,
  pakanDraftSchema,
  pakanIdParamSchema,
  pakanListQuerySchema,
  pakanListSummarySchema,
  pakanRowSchema,
  perhitunganInputSchema,
  sisaPakanInputSchema,
} from "../schemas/pemberian-pakan.js";
import {
  telurDetailSchema,
  telurDraftQuerySchema,
  telurDraftSchema,
  telurIdParamSchema,
  telurInputSchema,
  telurListQuerySchema,
  telurListSummarySchema,
  telurRowSchema,
} from "../schemas/produksi-telur.js";
import {
  afkirInputSchema,
  dayParamSchema,
  idParamSchema as populasiIdSchema,
  karantinaCreateSchema,
  karantinaUpdateSchema,
  pengadaanCreateSchema,
  pengadaanUpdateSchema,
  populasiFilterSchema,
  populasiInputSchema,
} from "../schemas/populasi.js";
import {
  samplingDetailSchema,
  samplingDraftQuerySchema,
  samplingDraftSchema,
  samplingIdParamSchema,
  samplingInputSchema,
  samplingListQuerySchema,
  samplingListSummarySchema,
  samplingRowSchema,
} from "../schemas/sampling-bobot.js";
import { uploadSchema } from "../schemas/upload.js";
import {
  permissionCodeSchema,
  permissionSchema,
  roleCodeParamSchema,
  roleListQuerySchema,
  roleListSummarySchema,
  roleSchema,
} from "../schemas/role.js";

import {
  strainIdParamSchema,
  strainListQuerySchema,
  strainListSummarySchema,
  strainMetricSchema,
  strainSchema,
} from "../schemas/master-kandang/strain.js";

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

/** Swagger UI has no nested tags, so the menu group is a shared prefix. */
const masterKandangTag = (menu: string) => `Master Data Kandang - ${menu}`;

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

for (const [method, path, summary, request, status] of [
  ["post", "/auth/login", "Log in and receive the session cookie", { body: { required: true, content: { "application/json": { schema: loginSchema } } } }, 200],
  ["post", "/auth/logout", "Log out", {}, 204],
  ["get", "/auth/me", "The logged in account", {}, 200],
  ["patch", "/auth/me", "Change your own name, avatar or password", { body: { required: true, content: { "application/json": { schema: updateProfileSchema } } } }, 200],
  ["post", "/auth/impersonate/{id}", "Act as another user (needs `user.impersonate`)", { params: userIdParamSchema }, 200],
  ["delete", "/auth/impersonate", "Return to your own account", {}, 200],
] as const) {
  registry.registerPath({
    method, path, tags: ["Auth"], summary, request,
    responses: {
      [status]: status === 200 ? json(authSchema, "Success") : { description: "Success" },
      400: json(errorSchema, "Validation error"),
      401: json(errorSchema, "Not logged in or wrong credentials"),
      403: json(errorSchema, "Not allowed"),
      404: json(errorSchema, "User not found"),
      409: json(errorSchema, "Not possible in the current session"),
    },
  });
}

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

registry.registerPath({
  method: "get",
  path: "/master-kandang/strains",
  tags: [masterKandangTag("Strain Ayam")],
  summary: "List chicken strains (read-only, from the SPMS database)",
  description: "Returns every strain unless `page` or `perPage` is sent.",
  request: { query: strainListQuerySchema },
  responses: {
    200: json(listResponseSchema(strainSchema, strainListSummarySchema), "List of strains"),
    400: json(errorSchema, "Invalid query"),
  },
});

registry.registerPath({
  method: "get",
  path: "/master-kandang/strains/{id}/metrics",
  tags: [masterKandangTag("Strain Ayam")],
  summary: "Standard metrics of a strain per week of age",
  request: { params: strainIdParamSchema },
  responses: {
    200: json(z.array(strainMetricSchema), "Metrics ordered by age"),
    400: json(errorSchema, "Invalid id"),
    404: json(errorSchema, "Strain not found"),
  },
});

const body = (schema: z.ZodType) => ({ required: true, content: { "application/json": { schema } } });
const kandangPath = (
  method: "get" | "post" | "patch" | "delete",
  path: string,
  summary: string,
  request: Parameters<typeof registry.registerPath>[0]["request"],
  status: number,
  schema?: z.ZodType,
) =>
  registry.registerPath({
    method,
    path,
    tags: [masterKandangTag("Kandang")],
    summary,
    request,
    responses: {
      [status]: schema ? json(schema, "Success") : { description: "Success" },
      400: json(errorSchema, "Validation error"),
      404: json(errorSchema, "Not found"),
    },
  });

kandangPath("get", "/master-kandang/kandang", "List kandang", { query: kandangListQuerySchema }, 200,
  listResponseSchema(kandangSchema, kandangListSummarySchema));
kandangPath("post", "/master-kandang/kandang", "Create a kandang, optionally generating flocks and pipa",
  { body: body(createKandangSchema) }, 201, kandangDetailSchema);
kandangPath("get", "/master-kandang/kandang/{id}", "Get a kandang with its flocks", { params: idParamSchema }, 200, kandangDetailSchema);
kandangPath("patch", "/master-kandang/kandang/{id}", "Update a kandang",
  { params: idParamSchema, body: body(updateKandangSchema) }, 200, kandangDetailSchema);
kandangPath("get", "/master-kandang/kandang/{id}/delete-impact", "Count the records that deleting a kandang removes",
  { params: idParamSchema }, 200, kandangDeleteImpactSchema);
kandangPath("delete", "/master-kandang/kandang/{id}", "Delete a kandang and all of its records", { params: idParamSchema }, 204);
kandangPath("post", "/master-kandang/kandang/{id}/flocks", "Add a flock",
  { params: idParamSchema, body: body(flockInputSchema) }, 201);
kandangPath("get", "/master-kandang/kandang/{id}/flocks/{flockId}", "Get a flock with its pipa",
  { params: flockParamSchema }, 200, flockDetailSchema);
kandangPath("patch", "/master-kandang/kandang/{id}/flocks/{flockId}", "Rename a flock",
  { params: flockParamSchema, body: body(flockInputSchema) }, 204);
kandangPath("post", "/master-kandang/kandang/{id}/flocks/{flockId}/pipas", "Add a pipa",
  { params: flockParamSchema, body: body(pipaInputSchema) }, 201);
kandangPath("patch", "/master-kandang/kandang/{id}/flocks/{flockId}/pipas/{pipaId}", "Update a pipa",
  { params: pipaParamSchema, body: body(pipaInputSchema) }, 204);
kandangPath("delete", "/master-kandang/kandang/{id}/flocks/{flockId}/pipas/{pipaId}", "Delete a pipa",
  { params: pipaParamSchema }, 204);

for (const [path, menu, label, item, input, query, summary] of [
  ["/master-kandang/jenis-pakan", "Jenis Pakan", "jenis pakan", masterSchema, masterInputSchema, masterListQuerySchema, masterListSummarySchema],
  ["/master-kandang/jenis-treatment", "Jenis Treatment", "jenis treatment", jenisTreatmentSchema, jenisTreatmentInputSchema, masterListQuerySchema, masterListSummarySchema],
  ["/master-kandang/metode-treatment", "Metode Treatment", "metode treatment", masterSchema, masterInputSchema, masterListQuerySchema, masterListSummarySchema],
  ["/master-kandang/customer-ayam-afkir", "Customer Ayam Afkir", "customer ayam afkir", customerSchema, customerInputSchema, customerListQuerySchema, customerListSummarySchema],
] as const) {
  const tags = [masterKandangTag(menu)];
  const invalid = json(errorSchema, "Validation error");
  const missing = json(errorSchema, "Not found");
  const duplicate = json(errorSchema, "Name already in use");
  registry.registerPath({
    method: "get", path, tags, summary: `List ${label}`, request: { query },
    responses: { 200: json(listResponseSchema(item, summary), "Success"), 400: invalid },
  });
  registry.registerPath({
    method: "post", path, tags, summary: `Create ${label}`, request: { body: body(input) },
    responses: { 201: json(item, "Created"), 400: invalid, 409: duplicate },
  });
  registry.registerPath({
    method: "patch", path: `${path}/{id}`, tags, summary: `Update ${label}`,
    request: { params: masterIdParamSchema, body: body(input === customerInputSchema ? customerInputSchema.partial() : input) },
    responses: { 200: json(item, "Updated"), 400: invalid, 404: missing, 409: duplicate },
  });
  registry.registerPath({
    method: "delete", path: `${path}/{id}`, tags, summary: `Delete ${label}`,
    request: { params: masterIdParamSchema },
    responses: { 204: { description: "Deleted" }, 404: missing },
  });
}

for (const [method, path, summary, request, status, schema] of [
  ["get", "/treatments", "List months that have treatments, per kandang", { query: treatmentListQuerySchema }, 200, listResponseSchema(treatmentBulanSchema, treatmentListSummarySchema)],
  ["get", "/treatments/calendar/{kandangId}/{bulan}", "Treatments of a kandang in one month", { params: treatmentMonthParamSchema }, 200, treatmentMonthSchema],
  ["post", "/treatments", "Create a treatment", { body: body(treatmentInputSchema) }, 201, treatmentSchema],
  ["patch", "/treatments/{id}", "Replace a treatment", { params: treatmentIdParamSchema, body: body(treatmentInputSchema) }, 200, treatmentSchema],
  ["patch", "/treatments/{id}/status", "Mark a treatment done or not done", { params: treatmentIdParamSchema, body: body(treatmentStatusSchema) }, 200, treatmentSchema],
  ["delete", "/treatments/{id}", "Delete a treatment", { params: treatmentIdParamSchema }, 204, undefined],
] as const) {
  registry.registerPath({
    method, path, tags: ["Treatment"], summary, request,
    responses: {
      [status]: schema ? json(schema, "Success") : { description: "Success" },
      400: json(errorSchema, "Validation error"),
      404: json(errorSchema, "Not found"),
    },
  });
}

const pakan = (method: "get" | "post" | "put" | "delete", path: string, summary: string, request: object, status: number, schema?: z.ZodType) =>
  registry.registerPath({
    method,
    path: `/pemberian-pakan${path}`,
    tags: ["Pemberian Pakan"],
    summary,
    request,
    responses: {
      [status]: schema ? json(schema, "Success") : { description: "Success" },
      400: json(errorSchema, "Validation error"),
      404: json(errorSchema, "Not found"),
      409: json(errorSchema, "Kandang and date already used"),
    },
  });
const pakanBody = (schema: z.ZodType) => ({
  params: pakanIdParamSchema,
  body: { required: true, content: { "application/json": { schema } } },
});

pakan("get", "", "List calculation, feeding, leftover and recap per kandang and day", { query: pakanListQuerySchema }, 200, listResponseSchema(pakanRowSchema, pakanListSummarySchema));
pakan("get", "/draft", "Starting values of a new calculation", { query: pakanDraftQuerySchema }, 200, pakanDraftSchema);
pakan("get", "/{id}", "Get one calculation with items and leftovers", { params: pakanIdParamSchema }, 200, pakanDetailSchema);
pakan("post", "", "Create a calculation", { body: { required: true, content: { "application/json": { schema: perhitunganInputSchema } } } }, 201, pakanDetailSchema);
pakan("put", "/{id}/perhitungan", "Edit the calculation", pakanBody(perhitunganInputSchema), 200, pakanDetailSchema);
pakan("put", "/{id}/sisa", "Record feeding and leftover per flock", pakanBody(sisaPakanInputSchema), 200, pakanDetailSchema);
pakan("delete", "/{id}/sisa", "Remove the recorded leftover", { params: pakanIdParamSchema }, 204);
pakan("post", "/{id}/duplicate", "Copy a calculation to another date or kandang", pakanBody(duplicatePakanSchema), 201, pakanDetailSchema);
pakan("delete", "/{id}", "Delete a calculation with its items and leftovers", { params: pakanIdParamSchema }, 204);

const telur = (method: "get" | "post" | "put" | "delete", path: string, summary: string, request: object, status: number, schema?: z.ZodType) =>
  registry.registerPath({
    method,
    path: `/produksi-telur${path}`,
    tags: ["Produksi Telur"],
    summary,
    request,
    responses: {
      [status]: schema ? json(schema, "Success") : { description: "Success" },
      400: json(errorSchema, "Validation error"),
      404: json(errorSchema, "Not found"),
      409: json(errorSchema, "Kandang and date already used"),
    },
  });
const telurBody = { required: true, content: { "application/json": { schema: telurInputSchema } } };

telur("get", "", "List egg production and recap per kandang and day", { query: telurListQuerySchema }, 200, listResponseSchema(telurRowSchema, telurListSummarySchema));
telur("get", "/draft", "Starting values of a new record", { query: telurDraftQuerySchema }, 200, telurDraftSchema);
telur("get", "/{id}", "Get one record with its flocks", { params: telurIdParamSchema }, 200, telurDetailSchema);
telur("post", "", "Create a record", { body: telurBody }, 201, telurDetailSchema);
telur("put", "/{id}", "Edit a record", { params: telurIdParamSchema, body: telurBody }, 200, telurDetailSchema);
telur("delete", "/{id}", "Delete a record with its flocks", { params: telurIdParamSchema }, 204);

const sampling = (method: "get" | "post" | "put" | "delete", path: string, summary: string, request: object, status: number, schema?: z.ZodType) =>
  registry.registerPath({
    method,
    path: `/sampling-bobot-ayam${path}`,
    tags: ["Sampling Bobot Ayam"],
    summary,
    request,
    responses: {
      [status]: schema ? json(schema, "Success") : { description: "Success" },
      400: json(errorSchema, "Validation error"),
      404: json(errorSchema, "Not found"),
      409: json(errorSchema, "Kandang and date already used"),
    },
  });
registry.registerPath({
  method: "get",
  path: "/dashboard/kandang",
  tags: ["Dashboard"],
  summary: "Weekly KPI, losses and summary of one kandang",
  request: { query: dashboardKandangQuerySchema },
  responses: {
    200: json(dashboardKandangSchema, "Success"),
    400: json(errorSchema, "Validation error"),
    404: json(errorSchema, "Not found"),
  },
});

const samplingBody = { required: true, content: { "application/json": { schema: samplingInputSchema } } };

sampling("get", "", "List body weight samplings with uniformity", { query: samplingListQuerySchema }, 200, listResponseSchema(samplingRowSchema, samplingListSummarySchema));
sampling("get", "/draft", "Age and living birds of a day", { query: samplingDraftQuerySchema }, 200, samplingDraftSchema);
sampling("get", "/{id}", "Get one sampling with its weights", { params: samplingIdParamSchema }, 200, samplingDetailSchema);
sampling("post", "", "Create a sampling", { body: samplingBody }, 201, samplingDetailSchema);
sampling("put", "/{id}", "Edit a sampling", { params: samplingIdParamSchema, body: samplingBody }, 200, samplingDetailSchema);
sampling("delete", "/{id}", "Delete a sampling with its weights", { params: samplingIdParamSchema }, 204);

const populasi = (method: "get" | "post" | "put" | "delete", path: string, tag: string, summary: string, request: object = {}) =>
  registry.registerPath({
    method,
    path,
    tags: [tag],
    summary,
    request,
    responses: {
      [method === "delete" ? 204 : 200]: { description: "Success" },
      400: json(errorSchema, "Validation error"),
      404: json(errorSchema, "Not found"),
      409: json(errorSchema, "Conflicts with existing records"),
    },
  });
const content = (schema: z.ZodType) => ({ body: { required: true, content: { "application/json": { schema } } } });
const byId = { params: populasiIdSchema };
const byDay = { params: dayParamSchema };
const filtered = { query: populasiFilterSchema };

populasi("get", "/pengadaan-ayam", "Pengadaan Ayam", "List arrivals", filtered);
populasi("get", "/pengadaan-ayam/{id}", "Pengadaan Ayam", "Get one arrival with distribution and files", byId);
populasi("post", "/pengadaan-ayam", "Pengadaan Ayam", "Create an arrival", content(pengadaanCreateSchema));
populasi("put", "/pengadaan-ayam/{id}", "Pengadaan Ayam", "Edit distribution and files", { ...byId, ...content(pengadaanUpdateSchema) });
populasi("delete", "/pengadaan-ayam/{id}", "Pengadaan Ayam", "Delete an arrival without population", byId);
populasi("get", "/populasi-ayam", "Populasi Ayam", "List population per kandang and day", filtered);
populasi("get", "/populasi-ayam/rekap", "Populasi Ayam", "Daily recap with running deaths and culls", filtered);
populasi("get", "/populasi-ayam/{kandangId}/{tanggal}", "Populasi Ayam", "Pipa table of one day, also for a new day", byDay);
populasi("post", "/populasi-ayam/{kandangId}/{tanggal}", "Populasi Ayam", "Record a new day", { ...byDay, ...content(populasiInputSchema) });
populasi("put", "/populasi-ayam/{kandangId}/{tanggal}", "Populasi Ayam", "Edit the newest day", { ...byDay, ...content(populasiInputSchema) });
populasi("delete", "/populasi-ayam/{kandangId}/{tanggal}", "Populasi Ayam", "Delete the newest day", byDay);
populasi("get", "/ayam-afkir", "Ayam Afkir", "List culled birds", filtered);
populasi("get", "/ayam-afkir/{id}", "Ayam Afkir", "Get one record with its pipa", byId);
populasi("put", "/ayam-afkir/{id}", "Ayam Afkir", "Fill in customer, price and cause", { ...byId, ...content(afkirInputSchema) });
populasi("get", "/ayam-karantina", "Ayam Karantina", "List quarantine records", filtered);
populasi("get", "/ayam-karantina/saldo/{kandangId}/{tanggal}", "Ayam Karantina", "Quarantine balance of a day", byDay);
populasi("get", "/ayam-karantina/{id}", "Ayam Karantina", "Get one record", byId);
populasi("post", "/ayam-karantina", "Ayam Karantina", "Create a record", content(karantinaCreateSchema));
populasi("put", "/ayam-karantina/{id}", "Ayam Karantina", "Edit the care data", { ...byId, ...content(karantinaUpdateSchema) });

export const openApiDocument = new OpenApiGeneratorV31(registry.definitions).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "MERN Poultry API",
    version: "0.1.0",
    description: "REST API for the MERN Poultry app.",
  },
  servers: [{ url: `http://localhost:${env.PORT}/api`, description: "Local" }],
});
