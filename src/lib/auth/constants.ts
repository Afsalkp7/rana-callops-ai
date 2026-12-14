/**
 * Session cookie naming. In production the `__Host-` prefix forces the
 * browser to require Secure, Path=/ and no Domain attribute.
 * Shared by proxy.ts (edge of the request) and route handlers.
 */
export const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production" ? "__Host-callops_session" : "callops_session";

/** Custom header required on every state-changing BFF request (CSRF defence). */
export const CSRF_HEADER = "x-callops-request";
export const CSRF_HEADER_VALUE = "1";

/** Routes reachable without a session. */
export const PUBLIC_PATHS = ["/login", "/session-expired", "/service-unavailable"];
