import type { Request, RequestHandler, Response } from "express";
import { PERMISSIONS, type PermissionCode } from "../constants/permissions.js";
import { permissionsOfRoles } from "../constants/roles.js";
import { prisma } from "../lib/prisma.js";
import { clearSession, readSession, type Session } from "../lib/session.js";
import { userInclude } from "../mappers/user.js";

export const findUser = (id: number) => prisma.user.findUnique({ where: { id }, include: userInclude });
export type UserRecord = NonNullable<Awaited<ReturnType<typeof findUser>>>;

export const permissionsOf = (user: { roles: { roleId: number }[] }) => permissionsOfRoles(user.roles.map((r) => r.roleId));

/** True if `target` has no access that `actor` lacks. Acting on such a user cannot escalate. */
export function covers(actor: UserRecord, target: { roles: { roleId: number }[] }) {
  const own = new Set(permissionsOf(actor));
  return permissionsOf(target).every((p) => own.has(p));
}

/** Why `actor` may not act as `target`, or null if allowed. */
export function impersonationError(actor: UserRecord, target: UserRecord) {
  if (!permissionsOf(actor).includes(PERMISSIONS.USER_IMPERSONATE.code)) return "You are not allowed to impersonate users";
  if (actor.id === target.id) return "You cannot impersonate yourself";
  // Impersonating must never grant more access than the actor already has.
  if (!covers(actor, target)) return "This user has access that you do not have";
  return null;
}

export type AuthContext = { session: Session; user: UserRecord; impersonator: UserRecord | null };

/**
 * The accounts behind the request, re-read from the database every time so that deleted users and
 * revoked permissions take effect immediately. Sends 401 and returns null if there is no valid session.
 */
export async function authenticate(req: Request, res: Response): Promise<AuthContext | null> {
  if (res.locals.auth) return res.locals.auth as AuthContext;
  const session = readSession(req);
  const user = session && (await findUser(session.userId));
  const impersonator = session?.actorId ? await findUser(session.actorId) : null;
  const valid = user && (!session.actorId || (impersonator && !impersonationError(impersonator, user)));
  if (!valid) {
    clearSession(res);
    res.status(401).json({ message: "Not logged in" });
    return null;
  }
  return (res.locals.auth = { session, user, impersonator });
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  if (await authenticate(req, res)) next();
};

/** Allows the request if the user has at least one of `codes`. */
export const requirePermission =
  (...codes: PermissionCode[]): RequestHandler =>
  async (req, res, next) => {
    const auth = await authenticate(req, res);
    if (!auth) return;
    const own = permissionsOf(auth.user);
    if (!codes.some((code) => own.includes(code))) {
      res.status(403).json({ message: "You do not have permission to do this" });
      return;
    }
    next();
  };
