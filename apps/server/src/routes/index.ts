import { Router } from "express";
import { healthRouter } from "./health.js";
import { usersRouter } from "./users.js";
import { strainsRouter } from "./strains.js";
import { uploadsRouter } from "./uploads.js";
import { kandangRouter } from "./kandang.js";
import { customerAyamAfkirRouter, jenisPakanRouter, jenisTreatmentRouter, metodeTreatmentRouter } from "./master.js";
import { permissionsRouter, rolesRouter } from "./roles.js";

export const router = Router();

router.use("/health", healthRouter);
router.use("/users", usersRouter);
router.use("/strains", strainsRouter);
router.use("/uploads", uploadsRouter);
router.use("/roles", rolesRouter);
router.use("/permissions", permissionsRouter);
router.use("/kandang", kandangRouter);
router.use("/jenis-pakan", jenisPakanRouter);
router.use("/jenis-treatment", jenisTreatmentRouter);
router.use("/metode-treatment", metodeTreatmentRouter);
router.use("/customer-ayam-afkir", customerAyamAfkirRouter);
