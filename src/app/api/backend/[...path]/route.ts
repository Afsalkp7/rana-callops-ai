import type { NextRequest } from "next/server";
import { resolveProxyRoute, type ProxyMethod } from "@/lib/api/allowlist";
import { backendFetch, readJson } from "@/lib/server/backend";
import {
  clearSessionCookie,
  errorResponse,
  getSessionToken,
  jsonNoStore,
  readLimitedBody,
  verifySameOrigin,
} from "@/lib/server/bff";

/**
 * Backend-for-frontend proxy. Reads the HttpOnly session cookie, forwards
 * the JWT as a Bearer token to an allowlisted NestJS endpoint, and returns
 * a sanitised JSON response. The backend remains the authorisation authority.
 */
async function handle(request: NextRequest, ctx: RouteContext<"/api/backend/[...path]">) {
  const method = request.method as ProxyMethod;
  const { path } = await ctx.params;

  const route = resolveProxyRoute(method, path, request.nextUrl.searchParams);
  if (!route) return errorResponse(404, "Not found");

  if (method !== "GET" && !verifySameOrigin(request)) {
    return errorResponse(403, "Cross-site request rejected");
  }

  const token = getSessionToken(request);
  // Health is public on the backend; every other route requires a session.
  if (!token && route.id !== "health") {
    return errorResponse(401, "Authentication required");
  }

  let body: string | undefined;
  if (method !== "GET") {
    const raw = await readLimitedBody(request);
    if (raw === null) return errorResponse(413, "Request body too large");
    if (raw) {
      try {
        JSON.parse(raw);
      } catch {
        return errorResponse(400, "Request body must be valid JSON");
      }
      body = raw;
    }
  }

  let upstream: Response;
  try {
    upstream = await backendFetch({
      method,
      path: route.path,
      search: route.search,
      token: route.id === "health" ? undefined : token,
      body,
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return errorResponse(timedOut ? 504 : 503, timedOut ? "Backend request timed out" : "Backend unavailable");
  }

  const payload = await readJson(upstream);

  if (upstream.status >= 500) {
    // Preserve the structured health payload on 503; strip everything else.
    if (route.id === "health" && payload && typeof payload === "object" && "services" in payload) {
      return jsonNoStore(payload, { status: upstream.status });
    }
    return errorResponse(upstream.status, "Upstream service error");
  }

  if (upstream.status >= 400) {
    const source = (payload ?? {}) as { message?: unknown; error?: unknown };
    const response = jsonNoStore(
      {
        statusCode: upstream.status,
        message: source.message ?? "Request failed",
        error: typeof source.error === "string" ? source.error : undefined,
      },
      { status: upstream.status },
    );
    // Token rejected by the backend: drop the stale cookie.
    return upstream.status === 401 ? clearSessionCookie(response) : response;
  }

  if (upstream.status >= 300) return errorResponse(502, "Unexpected upstream redirect");

  return jsonNoStore(payload ?? {}, { status: upstream.status });
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
