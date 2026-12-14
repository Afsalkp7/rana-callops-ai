import { NextResponse, type NextRequest } from "next/server";
import { loginSchema } from "@/lib/validation/auth";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import { backendFetch, readJson } from "@/lib/server/backend";
import {
  NO_STORE_HEADERS,
  errorResponse,
  readLimitedBody,
  sessionCookieOptions,
  verifySameOrigin,
} from "@/lib/server/bff";
import type { ApiEnvelope, User } from "@/lib/api/types";

interface LoginData {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

/**
 * Exchanges credentials for a backend JWT and stores it in an HttpOnly
 * cookie. The token itself is never returned to the browser.
 */
export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return errorResponse(403, "Cross-site request rejected");

  const raw = await readLimitedBody(request);
  if (raw === null) return errorResponse(413, "Request body too large");

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(raw || "{}");
  } catch {
    return errorResponse(400, "Request body must be valid JSON");
  }

  const credentials = loginSchema.safeParse(parsedBody);
  if (!credentials.success) return errorResponse(400, "Enter a valid email address and password.");

  let upstream: Response;
  try {
    upstream = await backendFetch({
      method: "POST",
      path: "auth/login",
      body: JSON.stringify(credentials.data),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return errorResponse(timedOut ? 504 : 503, timedOut ? "Backend request timed out" : "Backend unavailable");
  }

  if (upstream.status === 401 || upstream.status === 400) {
    return errorResponse(401, "Invalid email address or password.");
  }
  if (upstream.status === 429) return errorResponse(429, "Too many sign-in attempts. Try again later.");
  if (!upstream.ok) return errorResponse(upstream.status >= 500 ? 503 : 502, "Sign-in is temporarily unavailable.");

  const payload = (await readJson(upstream)) as ApiEnvelope<LoginData> | null;
  const data = payload?.data;
  if (!data?.accessToken || !data.user || typeof data.expiresIn !== "number") {
    return errorResponse(502, "Unexpected response from authentication service.");
  }

  const response = NextResponse.json(
    { message: "Login successful", data: { user: data.user, expiresIn: data.expiresIn } },
    { headers: NO_STORE_HEADERS },
  );
  response.cookies.set(SESSION_COOKIE_NAME, data.accessToken, sessionCookieOptions(data.expiresIn));
  return response;
}
