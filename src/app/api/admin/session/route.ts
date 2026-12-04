import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  createAdminSession,
  isAdminRequest,
  isValidAdminToken,
} from "@/lib/admin-auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
};

// Is this browser logged in?
export async function GET(request: Request) {
  return NextResponse.json({ loggedIn: isAdminRequest(request) });
}

// Log in: exchange ADMIN_TOKEN for an httpOnly session cookie.
export async function POST(request: Request) {
  if (!process.env.ADMIN_TOKEN?.trim()) {
    return NextResponse.json(
      { error: "Admin access is not configured on this server." },
      { status: 503 },
    );
  }

  const limit = await checkRateLimit(`admin-login:${getClientIp(request)}`, 10, 15 * 60 * 1000);
  if (!limit.success) {
    return NextResponse.json(
      { error: `Too many login attempts. Try again in ${Math.ceil(limit.resetInSec / 60)} minutes.` },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";

  if (!isValidAdminToken(token)) {
    return NextResponse.json({ error: "Invalid admin token." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, createAdminSession(), {
    ...cookieOptions,
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  });
  return response;
}

// Log out.
export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return response;
}
