/**
 * Query key factory. Every workspace-scoped key carries the workspaceId in
 * position 1 so cached data can never be shared between workspaces and a
 * whole workspace can be invalidated with a prefix match.
 */

export interface WorkspaceListFilters {
  page: number;
  limit: number;
  search?: string;
}

export interface CallFilters {
  page: number;
  limit: number;
  search?: string;
  direction?: string;
  fromDate?: string;
  toDate?: string;
}

export interface DeliveryFilters {
  page: number;
  limit: number;
  status?: string;
}

export interface DateRangeKey {
  fromDate: string;
  toDate: string;
}

export const queryKeys = {
  me: () => ["me"] as const,
  health: () => ["health"] as const,
  workspaces: (filters: WorkspaceListFilters) => ["workspaces", filters] as const,
  workspacesAll: () => ["workspaces"] as const,
  workspace: (workspaceId: string) => ["workspace", workspaceId] as const,
  calls: (workspaceId: string, filters: CallFilters) => ["calls", workspaceId, filters] as const,
  call: (workspaceId: string, callId: string) => ["call", workspaceId, callId] as const,
  usageSummary: (workspaceId: string, range: DateRangeKey) => ["usage-summary", workspaceId, range] as const,
  usageHistory: (workspaceId: string, range: DateRangeKey) => ["usage-history", workspaceId, range] as const,
  deliveries: (workspaceId: string, filters: DeliveryFilters) => ["deliveries", workspaceId, filters] as const,
  deliveriesAll: (workspaceId: string) => ["deliveries", workspaceId] as const,
  delivery: (workspaceId: string, deliveryId: string) => ["delivery", workspaceId, deliveryId] as const,
  deadLetters: (workspaceId: string, filters: DeliveryFilters) => ["dead-letters", workspaceId, filters] as const,
  deadLettersAll: (workspaceId: string) => ["dead-letters", workspaceId] as const,
} as const;

/** Extract the workspaceId a cached query belongs to (null for global keys). */
export function workspaceIdOfKey(key: readonly unknown[]): string | null {
  const scoped = new Set([
    "workspace",
    "calls",
    "call",
    "usage-summary",
    "usage-history",
    "deliveries",
    "delivery",
    "dead-letters",
  ]);
  return scoped.has(String(key[0])) && typeof key[1] === "string" ? key[1] : null;
}

/**
 * placeholderData helper for paginated lists: keeps the previous page while
 * the next one loads, but only within the same workspace. Usage:
 *   placeholderData: (prev, prevQuery) => keepPreviousWithinWorkspace(workspaceId, prev, prevQuery)
 */
export function keepPreviousWithinWorkspace<T>(
  workspaceId: string,
  previous: T | undefined,
  previousQuery?: { queryKey: readonly unknown[] },
): T | undefined {
  return previousQuery && workspaceIdOfKey(previousQuery.queryKey) === workspaceId ? previous : undefined;
}
