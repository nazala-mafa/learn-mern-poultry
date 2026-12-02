import { requirePermission } from "../middlewares/auth.js";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import express, { Router } from "express";
import multer from "multer";
import { env } from "../config/env.js";

// Allowed types -> extension used for the stored file (never trust the client's filename).
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "application/pdf": ".pdf",
};

export const UPLOAD_DIR = path.resolve(env.UPLOAD_DIR);
mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => {
      cb(null, `${Date.now()}-${randomBytes(6).toString("hex")}${ALLOWED_TYPES[file.mimetype]}`);
    },
  }),
  limits: { fileSize: env.UPLOAD_MAX_SIZE_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype in ALLOWED_TYPES) return cb(null, true);
    cb(Object.assign(new Error(`Unsupported file type: ${file.mimetype}`), { status: 415 }));
  },
});

export const uploadsRouter = Router();

// Single upload endpoint for every feature (avatars, documents, ...).
uploadsRouter.post("/", requirePermission("upload.create"), upload.single("file"), (req, res) => {
  if (!req.file) {
    res.status(400).json({ message: 'Missing file (multipart field "file")' });
    return;
  }
  const { filename, originalname, mimetype, size } = req.file;
  res.status(201).json({
    uri: `/api/uploads/${filename}`,
    filename,
    originalName: originalname,
    mimetype,
    size,
  });
});

// Serve stored files to logged in users. Cross-origin so the web app on another port can embed them.
uploadsRouter.use(
  (_req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
  },
  express.static(UPLOAD_DIR, {
    index: false,
    dotfiles: "deny",
    fallthrough: false,
    // Files need a session, so shared caches must not keep them.
    setHeaders: (res) => res.setHeader("Cache-Control", "private, max-age=0"),
  }),
);
