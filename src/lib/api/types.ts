/**
 * Response contracts mirrored from the NestJS backend source
 * (backend/src/modules/**). Dates arrive as ISO-8601 strings.
 */

export type PlatformRole = "admin" | "customer";

export interface User {
  id: string;
  firstName: string;
  lastName?: string;
  email: string;
  platformRole: PlatformRole;
}

export interface ApiEnvelope<T> {
  message: string;
  data: T;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface Paginated<T> {
  message: string;
  data: T[];
  pagination: Pagination;
}

/* ----------------------------- Workspaces ----------------------------- */

export const WORKSPACE_STATUSES = ["active", "inactive", "suspended", "archived"] as const;
export type WorkspaceStatus = (typeof WORKSPACE_STATUSES)[number];

export interface Organization {
  legalName?: string;
  industry?: string;
  website?: string;
  companySize?: string;
  logoUrl?: string;
  externalId?: string;
}

export interface Contact {
  name?: string;
  email?: string;
  phone?: string;
  designation?: string;
}

export interface Address {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
}

export interface WorkspaceSettings {
  timezone?: string;
  locale?: string;
  currency?: string;
}

export interface WebhookConfig {
  url: string;
  enabled: boolean;
  maxAttempts: number;
  backoffDelayMs: number;
  timeoutMs: number;
  updatedAt?: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description?: string;
  status: WorkspaceStatus;
  organization?: Organization;
  contact?: Contact;
  address?: Address;
  settings?: WorkspaceSettings;
  metadata?: Record<string, unknown>;
  webhook: WebhookConfig;
  createdAt: string;
  updatedAt: string;
}

export interface CreatedWorkspaceOwner {
  id: string;
  firstName: string;
  lastName?: string;
  email: string;
  platformRole: PlatformRole;
  workspaceRole: "owner";
}

export interface WorkspaceCredentials {
  apiKey: string;
  providerKey: string;
  webhookSecret: string;
}

export interface CreateWorkspaceResponse {
  message: string;
  data: {
    workspace: Omit<Workspace, "description" | "metadata">;
    owner: CreatedWorkspaceOwner;
  };
  credentials: WorkspaceCredentials;
}

/* -------------------------------- Calls ------------------------------- */

export const CALL_DIRECTIONS = ["inbound", "outbound"] as const;
export type CallDirection = (typeof CALL_DIRECTIONS)[number];

export interface Call {
  id: string;
  workspaceId: string;
  provider: string;
  externalCallId: string;
  providerEventId: string;
  direction: CallDirection;
  from?: string;
  to?: string;
  status: string;
  durationSeconds: number;
  startedAt: string;
  completedAt: string;
  receivedAt: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

/* -------------------------------- Usage ------------------------------- */

export interface UsageSummary {
  workspaceId: string;
  fromDate: string;
  toDate: string;
  timezone: "UTC";
  totalCalls: number;
  totalDurationSeconds: number;
  totalDurationMinutes: number;
  inboundCalls: number;
  outboundCalls: number;
  averageDurationSeconds: number;
}

export interface UsageDay {
  date: string;
  totalCalls: number;
  totalDurationSeconds: number;
  totalDurationMinutes: number;
  inboundCalls: number;
  outboundCalls: number;
}

export interface UsageHistoryResponse {
  message: string;
  data: UsageDay[];
  meta: { workspaceId: string; fromDate: string; toDate: string; timezone: "UTC" };
}

/* ----------------------------- Deliveries ----------------------------- */

export const DELIVERY_STATUSES = [
  "pending",
  "queued",
  "processing",
  "retrying",
  "delivered",
  "dead_letter",
  "skipped",
] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const ACTIVE_DELIVERY_STATUSES: readonly DeliveryStatus[] = [
  "pending",
  "queued",
  "processing",
  "retrying",
];

export interface Delivery {
  /** MongoDB document id. Used for routing and API calls. */
  id: string;
  workspaceId: string;
  /** Logical delivery UUID. Sent to receivers as X-Webhook-Id. */
  deliveryId: string;
  callId: string;
  eventType: string;
  targetUrl: string;
  status: DeliveryStatus;
  attempts: number;
  maxAttempts: number;
  backoffDelayMs: number;
  timeoutMs: number;
  nextAttemptAt: string | null;
  lastAttemptAt: string | null;
  deliveredAt: string | null;
  deadLetteredAt: string | null;
  lastError: string | null;
  lastHttpStatus: number | null;
  replayCount: number;
  generation: number;
  lastReplayedAt: string | null;
  createdAt: string;
  updatedAt: string;
  payload?: Record<string, unknown>;
}

/* -------------------------------- Health ------------------------------ */

export type ServiceState = "up" | "down";

export interface HealthStatus {
  status: "healthy" | "unhealthy";
  services: { mongodb: ServiceState; redis: ServiceState };
}
