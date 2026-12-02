import { Router } from "express";
import { kandangRouter } from "./kandang.js";
import { customerAyamAfkirRouter, jenisPakanRouter, jenisTreatmentRouter, metodeTreatmentRouter } from "./master.js";
import { strainsRouter } from "./strains.js";

/** Everything under the "Master Data Kandang" menu group. */
export const masterKandangRouter = Router();

masterKandangRouter.use("/strains", strainsRouter);
masterKandangRouter.use("/kandang", kandangRouter);
masterKandangRouter.use("/jenis-pakan", jenisPakanRouter);
masterKandangRouter.use("/jenis-treatment", jenisTreatmentRouter);
masterKandangRouter.use("/metode-treatment", metodeTreatmentRouter);
masterKandangRouter.use("/customer-ayam-afkir", customerAyamAfkirRouter);
