import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const usersRouter = Router();

const createUserSchema = z.object({
  email: z.email(),
  name: z.string().min(1).optional(),
});

usersRouter.get("/", async (_req, res) => {
  res.json(await prisma.user.findMany({ orderBy: { id: "desc" } }));
});

usersRouter.post("/", async (req, res) => {
  const data = createUserSchema.parse(req.body);
  res.status(201).json(await prisma.user.create({ data }));
});
