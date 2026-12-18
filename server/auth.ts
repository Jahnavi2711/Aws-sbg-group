import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { NextFunction, Request, Response } from "express";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import type { AdminAccountRecord, AdminRole, MemberUser, SessionUser } from "./types.js";

const SESSION_COOKIE_NAME = "aws_bu_session";
const USER_COOKIE_NAME = "aws_sbg_user_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const USER_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

// Ephemeral fallback secret for local dev only if SESSION_SECRET env is omitted;
// never a hardcoded static string.
const RUNTIME_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  return RUNTIME_FALLBACK_SECRET;
}

export function hashPasswordScrypt(password: string, salt?: string): string {
  const useSalt = salt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, useSalt, 64).toString("hex");
  return `scrypt$${useSalt}$${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexDigest] = parts;
  const expectedBuf = Buffer.from(hexDigest, "hex");
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function loadLocalAdminAccounts(): AdminAccountRecord[] {
  const rawEnv = process.env.ADMIN_ACCOUNTS_JSON?.trim();
  if (rawEnv) {
    try {
      const parsed = JSON.parse(rawEnv);
      if (Array.isArray(parsed)) return parsed;
    } catch (err) {
      console.error("Invalid ADMIN_ACCOUNTS_JSON format:", err);
    }
  }

  // Optional local admin registry file generated via `npm run admin:setup` (gitignored)
  const localAdminFile = path.join(process.cwd(), "server", "data", "admins.json");
  if (fs.existsSync(localAdminFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(localAdminFile, "utf-8"));
      if (Array.isArray(parsed)) return parsed;
    } catch (err) {
      console.error("Failed reading server/data/admins.json:", err);
    }
  }

  return [];
}

export function hasConfiguredAdmins(): boolean {
  if (process.env.AUTH_PROVIDER === "cognito") {
    return Boolean(process.env.COGNITO_USER_POOL_ID && process.env.COGNITO_CLIENT_ID);
  }
  return loadLocalAdminAccounts().length > 0;
}

export async function authenticateLocalCredentials(
  email: string,
  password: string
): Promise<SessionUser | null> {
  const accounts = loadLocalAdminAccounts();
  const normalized = email.trim().toLowerCase();
  const match = accounts.find((acc) => acc.email.trim().toLowerCase() === normalized);
  if (!match) return null;
  if (!verifyPasswordScrypt(password, match.passwordHash)) return null;
  return {
    email: match.email,
    name: match.name,
    role: match.role,
  };
}

let cognitoVerifier: ReturnType<typeof CognitoJwtVerifier.create> | null = null;

function getCognitoVerifier() {
  if (cognitoVerifier) return cognitoVerifier;
  const userPoolId = process.env.COGNITO_USER_POOL_ID?.trim();
  const clientId = process.env.COGNITO_CLIENT_ID?.trim();
  if (!userPoolId || !clientId) return null;

  cognitoVerifier = CognitoJwtVerifier.create({
    userPoolId,
    tokenUse: "id",
    clientId,
  });
  return cognitoVerifier;
}

export async function authenticateCognitoToken(idToken: string): Promise<SessionUser | null> {
  const verifier = getCognitoVerifier();
  if (!verifier) return null;
  try {
    const payload = await verifier.verify(idToken);
    const groups = (payload["cognito:groups"] as string[] | undefined) || [];
    let role: AdminRole | null = null;
    if (groups.includes("super_admin")) role = "super_admin";
    else if (groups.includes("content_editor")) role = "content_editor";
    else if (groups.includes("moderator")) role = "moderator";

    if (!role) return null; // Pre-authorized Cognito group required

    return {
      email: String(payload.email || payload["cognito:username"] || "cognito-admin"),
      name: String(payload.name || payload["cognito:username"] || "AWS Admin"),
      role,
    };
  } catch {
    return null;
  }
}

interface SessionPayload {
  user: SessionUser;
  exp: number;
}

export function signSessionToken(user: SessionUser): string {
  const payload: SessionPayload = {
    user,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionUser | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8")) as SessionPayload;
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return decoded.user;
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, user: SessionUser) {
  const token = signSessionToken(user);
  const isProd = process.env.NODE_ENV === "production";
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    maxAge: SESSION_TTL_MS,
    path: "/",
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
}

export interface AuthedRequest extends Request {
  adminUser?: SessionUser;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({ error: "Authentication required. Please sign in as an authorized admin." });
    return;
  }
  req.adminUser = user;
  next();
}

export function requireRole(...allowedRoles: AdminRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.adminUser) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    if (!allowedRoles.includes(req.adminUser.role)) {
      res.status(403).json({
        error: `Access denied for role '${req.adminUser.role}'. Required: ${allowedRoles.join(" or ")}.`,
      });
      return;
    }
    next();
  };
}

// =========================================================
// Student / Community Member Session Helpers (Isolated from Admin)
// =========================================================

interface UserSessionPayload {
  userId: string;
  email: string;
  exp: number;
}

export function signUserSessionToken(user: Pick<MemberUser, "id" | "email">): string {
  const payload: UserSessionPayload = {
    userId: user.id,
    email: user.email,
    exp: Date.now() + USER_SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`user:${encoded}`)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyUserSessionToken(token: string): { userId: string; email: string } | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`user:${encoded}`)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as UserSessionPayload;
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return { userId: decoded.userId, email: decoded.email };
  } catch {
    return null;
  }
}

export function setUserSessionCookie(res: Response, user: Pick<MemberUser, "id" | "email">) {
  const token = signUserSessionToken(user);
  const isProd = process.env.NODE_ENV === "production";
  res.cookie(USER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    maxAge: USER_SESSION_TTL_MS,
    path: "/",
  });
}

export function clearUserSessionCookie(res: Response) {
  res.clearCookie(USER_COOKIE_NAME, { path: "/" });
}

export interface MemberRequest extends Request {
  memberSession?: { userId: string; email: string };
}

export function requireMemberAuth(req: MemberRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.[USER_COOKIE_NAME];
  const session = verifyUserSessionToken(token);
  if (!session) {
    res.status(401).json({ error: "Please sign in to your student member account first." });
    return;
  }
  req.memberSession = session;
  next();
}
