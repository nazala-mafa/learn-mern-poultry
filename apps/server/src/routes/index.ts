import { requireAuth } from "../middlewares/auth.js";
import { Router } from "express";
import { dashboardRouter } from "./dashboard.js";
import { authRouter } from "./auth.js";
import { healthRouter } from "./health.js";
import { usersRouter } from "./users.js";
import { uploadsRouter } from "./uploads.js";
import { treatmentsRouter } from "./treatments.js";
import { pemberianPakanRouter } from "./pemberian-pakan.js";
import { produksiTelurRouter } from "./produksi-telur.js";
import { masterKandangRouter } from "./master-kandang/index.js";
import { ayamAfkirRouter, karantinaRouter, pengadaanRouter, populasiRouter } from "./populasi/index.js";
import { samplingBobotRouter } from "./sampling-bobot.js";
import { permissionsRouter, rolesRouter } from "./roles.js";

export const router = Router();

router.use("/health", healthRouter);
router.use("/auth", authRouter);
// Everything below needs a session; each route then checks its own permission.
router.use(requireAuth);
router.use("/dashboard", dashboardRouter);
router.use("/users", usersRouter);
router.use("/uploads", uploadsRouter);
router.use("/roles", rolesRouter);
router.use("/permissions", permissionsRouter);
router.use("/master-kandang", masterKandangRouter);
router.use("/treatments", treatmentsRouter);
router.use("/pemberian-pakan", pemberianPakanRouter);
router.use("/produksi-telur", produksiTelurRouter);
router.use("/sampling-bobot-ayam", samplingBobotRouter);
router.use("/pengadaan-ayam", pengadaanRouter);
router.use("/populasi-ayam", populasiRouter);
router.use("/ayam-afkir", ayamAfkirRouter);
router.use("/ayam-karantina", karantinaRouter);
