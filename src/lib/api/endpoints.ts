import { backend, request } from "@/lib/api/client";
import type {
  ApiEnvelope,
  Call,
  CreateWorkspaceResponse,
  Delivery,
  HealthStatus,
  Paginated,
  UsageHistoryResponse,
  UsageSummary,
  User,
  WebhookConfig,
  Workspace,
} from "@/lib/api/types";
import type { CallFilters, DateRangeKey, DeliveryFilters, WorkspaceListFilters } from "@/lib/query/keys";
import type { CreateWorkspacePayload } from "@/lib/validation/workspace";

const enc = encodeURIComponent;

/** Explicit, typed mapping of every backend operation used by the UI. */
export const api = {
  auth: {
    login: (body: { email: string; password: string }) =>
      request<ApiEnvelope<{ user: User; expiresIn: number }>>("/api/auth/login", { method: "POST", body }),
    logout: () => request<{ message: string }>("/api/auth/logout", { method: "POST" }),
    me: (signal?: AbortSignal) => request<ApiEnvelope<User>>("/api/auth/me", { signal }),
  },

  health: (signal?: AbortSignal) =>
    // 503 still carries per-service status; return it instead of throwing.
    backend<HealthStatus>("health", { signal, acceptStatuses: [503] }),

  workspaces: {
    list: (filters: WorkspaceListFilters, signal?: AbortSignal) =>
      backend<Paginated<Workspace>>("workspaces", { query: { ...filters }, signal }),
    get: (workspaceId: string, signal?: AbortSignal) =>
      backend<ApiEnvelope<Workspace>>(`workspaces/${enc(workspaceId)}`, { signal }),
    create: (body: CreateWorkspacePayload) =>
      backend<CreateWorkspaceResponse>("workspaces", { method: "POST", body }),
    updateWebhook: (workspaceId: string, body: Partial<Omit<WebhookConfig, "updatedAt">>) =>
      backend<ApiEnvelope<Workspace>>(`workspaces/${enc(workspaceId)}/webhook`, { method: "PATCH", body }),
  },

  calls: {
    list: (workspaceId: string, filters: CallFilters, signal?: AbortSignal) =>
      backend<Paginated<Call>>(`workspaces/${enc(workspaceId)}/calls`, { query: { ...filters }, signal }),
    get: (workspaceId: string, callId: string, signal?: AbortSignal) =>
      backend<ApiEnvelope<Call>>(`workspaces/${enc(workspaceId)}/calls/${enc(callId)}`, { signal }),
  },

  usage: {
    summary: (workspaceId: string, range: DateRangeKey, signal?: AbortSignal) =>
      backend<ApiEnvelope<UsageSummary>>(`workspaces/${enc(workspaceId)}/usage/summary`, {
        query: { ...range },
        signal,
      }),
    history: (workspaceId: string, range: DateRangeKey, signal?: AbortSignal) =>
      backend<UsageHistoryResponse>(`workspaces/${enc(workspaceId)}/usage/history`, {
        query: { ...range },
        signal,
      }),
  },

  deliveries: {
    list: (workspaceId: string, filters: DeliveryFilters, signal?: AbortSignal) =>
      backend<Paginated<Delivery>>(`workspaces/${enc(workspaceId)}/deliveries`, { query: { ...filters }, signal }),
    deadLetters: (workspaceId: string, filters: DeliveryFilters, signal?: AbortSignal) =>
      backend<Paginated<Delivery>>(`workspaces/${enc(workspaceId)}/deliveries/dead-letter`, {
        query: { page: filters.page, limit: filters.limit },
        signal,
      }),
    get: (workspaceId: string, id: string, signal?: AbortSignal) =>
      backend<ApiEnvelope<Delivery>>(`workspaces/${enc(workspaceId)}/deliveries/${enc(id)}`, { signal }),
    replay: (workspaceId: string, id: string) =>
      backend<ApiEnvelope<Delivery>>(`workspaces/${enc(workspaceId)}/deliveries/${enc(id)}/replay`, {
        method: "POST",
      }),
  },
};
