import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  DATABASE_URL: z.string().min(1),
  DATABASE_HOST: z.string().default("localhost"),
  DATABASE_PORT: z.coerce.number().default(3306),
  DATABASE_USER: z.string(),
  DATABASE_PASSWORD: z.string().default(""),
  DATABASE_NAME: z.string(),
  // Source database of the strain master data (same server and credentials, read-only).
  SPMS_DATABASE_NAME: z.string().regex(/^\w+$/).default("md25_spms"),
  // Signs the session cookie. Changing it logs everyone out.
  SESSION_SECRET: z.string().min(32),
  UPLOAD_DIR: z.string().default("uploads"),
  // Built web app to serve alongside the API (production image). Unset in development.
  WEB_DIR: z.string().optional(),
  UPLOAD_MAX_SIZE_MB: z.coerce.number().positive().default(5),
});

export const env = envSchema.parse(process.env);
