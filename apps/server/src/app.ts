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

app.use(
  helmet({
    // Swagger UI is served over plain HTTP in dev; don't force HTTPS sub-requests.
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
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

app.use(notFound);
app.use(errorHandler);
