import { createHmac, timingSafeEqual } from "node:crypto";
import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";

/** `userId` is who the request acts as; `actorId` is the real account while impersonating. */
export type Session = { userId: number; actorId?: number; expiresAt: number };

const COOKIE = "session";
const MAX_AGE_MS = 8 * 60 * 60 * 1000;

const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.NODE_ENV === "production",
  path: "/",
};

const sign = (payload: string) => createHmac("sha256", env.SESSION_SECRET).update(payload).digest("base64url");

/** Writes a signed cookie. Pass `expiresAt` to keep the lifetime of the session being replaced. */
export function setSession(res: Response, { expiresAt = Date.now() + MAX_AGE_MS, ...ids }: Omit<Session, "expiresAt"> & { expiresAt?: number }) {
  const payload = Buffer.from(JSON.stringify({ ...ids, expiresAt })).toString("base64url");
  res.cookie(COOKIE, `${payload}.${sign(payload)}`, { ...cookieOptions, expires: new Date(expiresAt) });
}

export const clearSession = (res: Response) => res.clearCookie(COOKIE, cookieOptions);

/** The session of the request, or null if it is missing, tampered with or expired. */
export function readSession(req: Request): Session | null {
  const value = req.headers.cookie
    ?.split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  const [payload, signature] = value?.split(".") ?? [];
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  const session = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
  return session.expiresAt > Date.now() ? session : null;
}
