import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { clearSession, setSession } from "../lib/session.js";
import { toUserDto, userInclude } from "../mappers/user.js";
import { authenticate, findUser, impersonationError, permissionsOf, type UserRecord } from "../middlewares/auth.js";
import { loginSchema, updateProfileSchema } from "../schemas/auth.js";
import { userIdParamSchema } from "../schemas/user.js";

const toAuth = (user: UserRecord, impersonator: UserRecord | null) => ({
  user: toUserDto(user),
  permissions: permissionsOf(user),
  impersonator: impersonator && toUserDto(impersonator),
});

export const authRouter = Router();

authRouter.post("/login", async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  // The only query that needs the hash; it is stripped before the user is returned.
  const found = await prisma.user.findUnique({ where: { email }, include: userInclude, omit: { password: false } });
  const { password: hash, ...user } = found ?? {};
  if (!found || !(await bcrypt.compare(password, hash!))) {
    res.status(401).json({ message: "Wrong email or password" });
    return;
  }
  setSession(res, { userId: found.id });
  res.json(toAuth(user as UserRecord, null));
});

authRouter.post("/logout", (_req, res) => {
  clearSession(res);
  res.status(204).end();
});

authRouter.get("/me", async (req, res) => {
  const auth = await authenticate(req, res);
  if (auth) res.json(toAuth(auth.user, auth.impersonator));
});

// Own profile: needs no permission. Email and roles stay with user management.
authRouter.patch("/me", async (req, res) => {
  const auth = await authenticate(req, res);
  if (!auth) return;
  if (auth.impersonator) {
    res.status(403).json({ message: "You cannot change a profile while impersonating" });
    return;
  }
  const { currentPassword, password, ...data } = updateProfileSchema.parse(req.body);
  const { id } = auth.user;
  if (password) {
    const { password: hash } = await prisma.user.findUniqueOrThrow({ where: { id }, select: { password: true } });
    if (!(await bcrypt.compare(currentPassword!, hash))) {
      // Not 401: the session is fine.
      res.status(400).json({ message: "Wrong current password" });
      return;
    }
  }
  const user = await prisma.user.update({
    where: { id },
    data: { ...data, ...(password && { password: await bcrypt.hash(password, 10) }) },
    include: userInclude,
  });
  res.json(toAuth(user, null));
});

// Start impersonating
authRouter.post("/impersonate/:id", async (req, res) => {
  const auth = await authenticate(req, res);
  if (!auth) return;
  const { id } = userIdParamSchema.parse(req.params);
  if (auth.impersonator) {
    res.status(409).json({ message: "Stop the current impersonation first" });
    return;
  }
  const target = await findUser(id);
  if (!target) {
    res.status(404).json({ message: `User ${id} not found` });
    return;
  }
  const error = impersonationError(auth.user, target);
  if (error) {
    res.status(403).json({ message: error });
    return;
  }
  setSession(res, { userId: target.id, actorId: auth.user.id, expiresAt: auth.session.expiresAt });
  console.info(`User ${auth.user.id} started impersonating user ${target.id}`);
  res.json(toAuth(target, auth.user));
});

// Stop impersonating
authRouter.delete("/impersonate", async (req, res) => {
  const auth = await authenticate(req, res);
  if (!auth) return;
  const { session, user, impersonator } = auth;
  if (!impersonator) {
    res.status(409).json({ message: "You are not impersonating anyone" });
    return;
  }
  setSession(res, { userId: impersonator.id, expiresAt: session.expiresAt });
  console.info(`User ${impersonator.id} stopped impersonating user ${user.id}`);
  res.json(toAuth(impersonator, null));
});
