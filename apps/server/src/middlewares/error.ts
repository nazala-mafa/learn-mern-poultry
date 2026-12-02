import type { ErrorRequestHandler, RequestHandler } from "express";
import { MulterError } from "multer";
import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client.js";

export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({ message: `Not found: ${req.method} ${req.originalUrl}` });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ message: "Validation error", issues: err.issues });
    return;
  }
  if (err instanceof MulterError) {
    res.status(err.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ message: err.message });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2025") {
      res.status(404).json({ message: "Record not found" });
      return;
    }
    if (err.code === "P2003") {
      res.status(409).json({ message: "This record is still in use" });
      return;
    }
    if (err.code === "P2002") {
      res.status(409).json({ message: "A record with this value already exists" });
      return;
    }
  }
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: err.message ?? "Internal server error" });
};
