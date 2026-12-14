import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { getServerEnv } from "@/config/env";
import { CSRF_HEADER, CSRF_HEADER_VALUE, SESSION_COOKIE_NAME } from "@/lib/auth/constants";

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  Pragma: "no-cache",
} as const;

export function jsonNoStore(body: unknown, init?: { status?: number }) {
  return NextResponse.json(body, { status: init?.status ?? 200, headers: NO_STORE_HEADERS });
}

export function errorResponse(status: number, message: string, extra?: Record<string, unknown>) {
  return jsonNoStore({ statusCode: status, message, ...extra }, { status });
}

/**
 * CSRF defence for state-changing requests:
 *  1. Origin (or Referer) must match this application's origin.
 *  2. A custom header must be present; browsers cannot send it cross-origin
 *     without a CORS preflight, which this app never approves.
 * The session cookie is additionally SameSite=Lax.
 */
export function verifySameOrigin(request: NextRequest): boolean {
  if (request.headers.get(CSRF_HEADER) !== CSRF_HEADER_VALUE) return false;

  const allowed = new Set<string>([request.nextUrl.origin]);
  const { NEXT_PUBLIC_APP_URL } = getServerEnv();
  if (NEXT_PUBLIC_APP_URL) allowed.add(new URL(NEXT_PUBLIC_APP_URL).origin);

  const origin = request.headers.get("origin");
  if (origin) return allowed.has(origin);

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return allowed.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }
  return false;
}

export function getSessionToken(request: NextRequest): string | undefined {
  const value = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  return value && value.length < 4096 ? value : undefined;
}

export function sessionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.max(0, Math.floor(maxAgeSeconds)),
  };
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE_NAME, "", sessionCookieOptions(0));
  return response;
}

/** Maximum JSON body accepted from the browser (workspace creation incl. 16 KB metadata). */
export const MAX_BODY_BYTES = 64 * 1024;

export async function readLimitedBody(request: NextRequest): Promise<string | null> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return null;
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) return null;
  return text;
}
