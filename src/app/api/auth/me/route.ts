import type { NextRequest } from "next/server";
import { backendFetch, readJson } from "@/lib/server/backend";
import { clearSessionCookie, errorResponse, getSessionToken, jsonNoStore } from "@/lib/server/bff";

/** Returns the authenticated profile as verified by the backend. */
export async function GET(request: NextRequest) {
  const token = getSessionToken(request);
  if (!token) return errorResponse(401, "Authentication required");

  let upstream: Response;
  try {
    upstream = await backendFetch({ path: "auth/me", token });
  } catch {
    return errorResponse(503, "Backend unavailable");
  }

  if (upstream.status === 401) {
    return clearSessionCookie(errorResponse(401, "Session expired"));
  }
  if (!upstream.ok) return errorResponse(upstream.status >= 500 ? 503 : upstream.status, "Unable to load profile");

  return jsonNoStore(await readJson(upstream));
}
