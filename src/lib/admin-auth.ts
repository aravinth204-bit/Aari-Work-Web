import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

/**
 * Admin authentication.
 *
 * The admin logs in once with ADMIN_TOKEN (POST /api/admin/session) and gets
 * an httpOnly session cookie, so the token never lives in browser storage.
 * A `Authorization: Bearer <ADMIN_TOKEN>` header is still accepted for
 * scripts. Sessions are signed with ADMIN_TOKEN itself: changing the token
 * logs every browser out.
 */

export const ADMIN_SESSION_COOKIE = "aari_admin_session";
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function expectedToken(): string | undefined {
  return process.env.ADMIN_TOKEN?.trim() || undefined;
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function sign(expiresAt: number, secret: string): string {
  return createHmac("sha256", secret).update(`aari-admin:${expiresAt}`).digest("hex");
}

/** True when `candidate` is the configured admin token. */
export function isValidAdminToken(candidate: string): boolean {
  const expected = expectedToken();
  return Boolean(expected) && safeEqual(candidate.trim(), expected!);
}

/** Builds a signed session value: `<expiresAtMs>.<hmac>`. */
export function createAdminSession(): string {
  const secret = expectedToken();
  if (!secret) throw new Error("ADMIN_TOKEN is not configured.");
  const expiresAt = Date.now() + ADMIN_SESSION_MAX_AGE_SECONDS * 1000;
  return `${expiresAt}.${sign(expiresAt, secret)}`;
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

function hasValidSessionCookie(request: Request, secret: string): boolean {
  const value = readCookie(request, ADMIN_SESSION_COOKIE);
  if (!value) return false;
  const [expiresRaw, signature] = value.split(".");
  const expiresAt = Number(expiresRaw);
  if (!Number.isSafeInteger(expiresAt) || expiresAt < Date.now() || !signature) return false;
  return safeEqual(signature, sign(expiresAt, secret));
}

function hasValidBearer(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  return Boolean(provided) && safeEqual(provided, secret);
}

/**
 * Cookie-authenticated writes must come from this site. SameSite=Strict
 * already blocks cross-site cookies; this is a second line of defence.
 */
function isSameOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD") return true;
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser clients do not send Origin
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * True when the request comes from a logged-in admin. For routes that are
 * public but give admins extra abilities.
 */
export function isAdminRequest(request: Request): boolean {
  const secret = expectedToken();
  if (!secret) return false;
  if (hasValidBearer(request, secret)) return true;
  return hasValidSessionCookie(request, secret) && isSameOrigin(request);
}

/**
 * Guards admin-only API routes. Returns a response when the request must be
 * rejected, or `null` when the caller may continue. When ADMIN_TOKEN is not
 * configured the endpoint is disabled instead of being left open.
 */
export function requireAdmin(request: Request): NextResponse | null {
  if (!expectedToken()) {
    return NextResponse.json(
      { error: "Admin access is not configured on this server." },
      { status: 503 },
    );
  }

  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  return null;
}
