/**
 * Explicit allowlist of backend operations reachable through the BFF proxy
 * (/api/backend/*). Anything not listed here is rejected with 404 before a
 * request is made to the backend. Query parameters are filtered per route.
 *
 * Kept free of server-only imports so it can be unit tested.
 */

export type ProxyMethod = "GET" | "POST" | "PATCH";

const OBJECT_ID = "[a-f0-9]{24}";

interface AllowedRoute {
  id: string;
  method: ProxyMethod;
  pattern: RegExp;
  query: readonly string[];
  /** Responses that contain one-time secrets. */
  sensitive?: boolean;
}

const PAGINATION = ["page", "limit"] as const;

export const ALLOWED_ROUTES: readonly AllowedRoute[] = [
  { id: "health", method: "GET", pattern: /^health$/, query: [] },
  { id: "workspaces.list", method: "GET", pattern: /^workspaces$/, query: [...PAGINATION, "search"] },
  { id: "workspaces.create", method: "POST", pattern: /^workspaces$/, query: [], sensitive: true },
  { id: "workspaces.get", method: "GET", pattern: new RegExp(`^workspaces/${OBJECT_ID}$`), query: [] },
  {
    id: "workspaces.webhook.update",
    method: "PATCH",
    pattern: new RegExp(`^workspaces/${OBJECT_ID}/webhook$`),
    query: [],
  },
  {
    id: "calls.list",
    method: "GET",
    pattern: new RegExp(`^workspaces/${OBJECT_ID}/calls$`),
    query: [...PAGINATION, "search", "direction", "fromDate", "toDate"],
  },
  {
    id: "calls.get",
    method: "GET",
    pattern: new RegExp(`^workspaces/${OBJECT_ID}/calls/${OBJECT_ID}$`),
    query: [],
  },
  {
    id: "usage.summary",
    method: "GET",
    pattern: new RegExp(`^workspaces/${OBJECT_ID}/usage/summary$`),
    query: ["fromDate", "toDate"],
  },
  {
    id: "usage.history",
    method: "GET",
    pattern: new RegExp(`^workspaces/${OBJECT_ID}/usage/history$`),
    query: ["fromDate", "toDate"],
  },
  {
    id: "deliveries.list",
    method: "GET",
    pattern: new RegExp(`^workspaces/${OBJECT_ID}/deliveries$`),
    query: [...PAGINATION, "status"],
  },
  {
    id: "deliveries.deadLetter",
    method: "GET",
    pattern: new RegExp(`^workspaces/${OBJECT_ID}/deliveries/dead-letter$`),
    query: [...PAGINATION],
  },
  {
    id: "deliveries.get",
    method: "GET",
    pattern: new RegExp(`^workspaces/${OBJECT_ID}/deliveries/${OBJECT_ID}$`),
    query: [],
  },
  {
    id: "deliveries.replay",
    method: "POST",
    pattern: new RegExp(`^workspaces/${OBJECT_ID}/deliveries/${OBJECT_ID}/replay$`),
    query: [],
  },
];

export interface ResolvedRoute {
  id: string;
  path: string;
  search: URLSearchParams;
  sensitive: boolean;
}

const MAX_QUERY_VALUE_LENGTH = 200;

/**
 * Match path segments + method against the allowlist.
 * Returns null when the operation is not permitted.
 */
export function resolveProxyRoute(
  method: string,
  segments: readonly string[],
  query: URLSearchParams,
): ResolvedRoute | null {
  if (segments.length === 0 || segments.length > 6) return null;
  if (segments.some((s) => !/^[A-Za-z0-9-]+$/.test(s))) return null;

  const path = segments.join("/");
  const route = ALLOWED_ROUTES.find((r) => r.method === method && r.pattern.test(path));
  if (!route) return null;

  const search = new URLSearchParams();
  for (const key of route.query) {
    const value = query.get(key);
    if (value !== null && value !== "" && value.length <= MAX_QUERY_VALUE_LENGTH) {
      search.set(key, value);
    }
  }

  return { id: route.id, path, search, sensitive: Boolean(route.sensitive) };
}
