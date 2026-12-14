import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import { backendFetch, readJson } from "@/lib/server/backend";
import type { ApiEnvelope, User } from "@/lib/api/types";

export type SessionState =
  | { state: "authenticated"; user: User }
  | { state: "anonymous" }
  | { state: "expired" }
  | { state: "unavailable" };

function isUser(value: unknown): value is User {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.email === "string" &&
    typeof v.firstName === "string" &&
    (v.platformRole === "admin" || v.platformRole === "customer")
  );
}

/**
 * Resolves the current user by asking the backend (GET /auth/me).
 * JWT claims are never decoded or trusted locally.
 * Deduplicated per request via React cache().
 */
export const getSession = cache(async (): Promise<SessionState> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return { state: "anonymous" };

  let response: Response;
  try {
    response = await backendFetch({ path: "auth/me", token, timeoutMs: 8_000 });
  } catch {
    return { state: "unavailable" };
  }

  if (response.status === 401) return { state: "expired" };
  if (!response.ok) return { state: "unavailable" };

  const body = (await readJson(response)) as ApiEnvelope<unknown> | null;
  if (!isUser(body?.data)) return { state: "unavailable" };
  return { state: "authenticated", user: body.data };
});
