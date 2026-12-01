import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { createUserSchema } from "../schemas/user.js";

export const usersRouter = Router();

usersRouter.get("/", async (_req, res) => {
  res.json(await prisma.user.findMany({ orderBy: { id: "desc" } }));
});

usersRouter.post("/", async (req, res) => {
  const data = createUserSchema.parse(req.body);
  res.status(201).json(await prisma.user.create({ data }));
});
