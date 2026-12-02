import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import { PERMISSIONS } from "../constants/permissions.js";
import { permissionsOfRoles } from "../constants/roles.js";
import { prisma } from "../lib/prisma.js";
import { clearSession, readSession, setSession } from "../lib/session.js";
import { toUserDto, userInclude } from "../mappers/user.js";
import { loginSchema } from "../schemas/auth.js";
import { userIdParamSchema } from "../schemas/user.js";

const findUser = (id: number) => prisma.user.findUnique({ where: { id }, include: userInclude });
type UserRecord = NonNullable<Awaited<ReturnType<typeof findUser>>>;

const permissionsOf = (user: UserRecord) => permissionsOfRoles(user.roles.map((r) => r.roleId));

const toAuth = (user: UserRecord, impersonator: UserRecord | null) => ({
  user: toUserDto(user),
  permissions: permissionsOf(user),
  impersonator: impersonator && toUserDto(impersonator),
});

/** Why `actor` may not act as `target`, or null if allowed. */
function impersonationError(actor: UserRecord, target: UserRecord) {
  const own = new Set(permissionsOf(actor));
  if (!own.has(PERMISSIONS.USER_IMPERSONATE.code)) return "You are not allowed to impersonate users";
  if (actor.id === target.id) return "You cannot impersonate yourself";
  // Impersonating must never grant more access than the actor already has.
  if (permissionsOf(target).some((p) => !own.has(p))) return "This user has access that you do not have";
  return null;
}

/**
 * The accounts behind the request, re-read from the database every time so that deleted users and
 * revoked permissions take effect immediately. Sends 401 and returns null if there is no valid session.
 */
async function authenticate(req: Request, res: Response) {
  const session = readSession(req);
  const user = session && (await findUser(session.userId));
  const impersonator = session?.actorId ? await findUser(session.actorId) : null;
  const valid = user && (!session.actorId || (impersonator && !impersonationError(impersonator, user)));
  if (!valid) {
    clearSession(res);
    res.status(401).json({ message: "Not logged in" });
    return null;
  }
  return { session, user, impersonator };
}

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
