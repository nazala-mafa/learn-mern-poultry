import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.js";
import { router } from "./routes/index.js";
import { openApiDocument } from "./docs/openapi.js";
import { errorHandler, notFound } from "./middlewares/error.js";

export const app = express();

const webDir = env.WEB_DIR ? path.resolve(env.WEB_DIR) : undefined;

// index.html has an inline theme script; allow exactly that script through the CSP.
const inlineScriptHashes = webDir
  ? [...readFileSync(path.join(webDir, "index.html"), "utf8").matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
      ([, code]) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`,
    )
  : [];

app.use(
  helmet({
    // Swagger UI is served over plain HTTP in dev; don't force HTTPS sub-requests.
    contentSecurityPolicy: {
      directives: { upgradeInsecureRequests: null, scriptSrc: ["'self'", ...inlineScriptHashes] },
    },
  }),
);
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json());
app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/api/docs.json", (_req, res) => {
  res.json(openApiDocument);
});
app.use(
  "/api/docs",
  swaggerUi.serve,
  swaggerUi.setup(openApiDocument, { customSiteTitle: "MERN Poultry API Docs" }),
);

app.use("/api", router);

if (webDir) {
  app.use(express.static(webDir));
  // SPA fallback: client-side routes all load index.html. Unknown /api paths stay 404 JSON.
  app.get(/^(?!\/api(\/|$)).*/, (_req, res) => res.sendFile("index.html", { root: webDir }));
}

app.use(notFound);
app.use(errorHandler);
