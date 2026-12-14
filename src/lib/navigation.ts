import type { PlatformRole } from "@/lib/api/types";

/**
 * Navigation model (pure, unit-tested). Hiding links is a UX affordance
 * only — the backend guards and server layouts enforce access.
 */

export type NavIcon =
  | "dashboard"
  | "workspaces"
  | "health"
  | "overview"
  | "calls"
  | "usage"
  | "deliveries"
  | "dead-letter"
  | "webhook"
  | "info"
  | "integrations"
  | "profile"
  | "switch";

export interface NavItem {
  label: string;
  href: string;
  icon: NavIcon;
  badge?: number;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const workspacePaths = (workspaceId: string) => {
  const base = `/workspaces/${workspaceId}`;
  return {
    dashboard: `${base}/dashboard`,
    calls: `${base}/calls`,
    call: (callId: string) => `${base}/calls/${callId}`,
    usage: `${base}/usage`,
    deliveries: `${base}/deliveries`,
    delivery: (id: string) => `${base}/deliveries/${id}`,
    deadLetter: `${base}/deliveries/dead-letter`,
    webhookSettings: `${base}/settings/webhook`,
    generalSettings: `${base}/settings/general`,
    integrations: `${base}/integrations`,
    adminOverview: `/admin/workspaces/${workspaceId}`,
  };
};

export const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/;

/** Workspace id embedded in the current path, if any. */
export function workspaceIdFromPath(pathname: string): string | null {
  const match = /^\/(?:admin\/)?workspaces\/([a-f0-9]{24})(?:\/|$)/.exec(pathname);
  return match ? match[1]! : null;
}

function workspaceItems(workspaceId: string, deadLetterCount?: number) {
  const p = workspacePaths(workspaceId);
  return {
    dashboard: { label: "Dashboard", href: p.dashboard, icon: "dashboard" as const },
    calls: { label: "Calls", href: p.calls, icon: "calls" as const },
    usage: { label: "Usage analytics", href: p.usage, icon: "usage" as const },
    deliveries: { label: "Webhook deliveries", href: p.deliveries, icon: "deliveries" as const },
    deadLetter: {
      label: "Dead letter queue",
      href: p.deadLetter,
      icon: "dead-letter" as const,
      badge: deadLetterCount && deadLetterCount > 0 ? deadLetterCount : undefined,
    },
    webhook: { label: "Webhook configuration", href: p.webhookSettings, icon: "webhook" as const },
    info: { label: "Workspace information", href: p.generalSettings, icon: "info" as const },
    integrations: { label: "Integration guide", href: p.integrations, icon: "integrations" as const },
  };
}

export function buildNavigation(params: {
  role: PlatformRole;
  workspaceId?: string | null;
  deadLetterCount?: number;
}): NavGroup[] {
  const { role, workspaceId, deadLetterCount } = params;

  if (role === "admin") {
    const groups: NavGroup[] = [
      {
        label: "Platform",
        items: [
          { label: "Dashboard", href: "/admin/dashboard", icon: "dashboard" },
          { label: "Workspaces", href: "/admin/workspaces", icon: "workspaces" },
          { label: "System health", href: "/admin/health", icon: "health" },
        ],
      },
    ];
    if (workspaceId) {
      const w = workspaceItems(workspaceId, deadLetterCount);
      groups.push({
        label: "Selected workspace",
        items: [
          { label: "Workspace overview", href: workspacePaths(workspaceId).adminOverview, icon: "overview" },
          w.dashboard,
          w.calls,
          w.usage,
          w.deliveries,
          w.deadLetter,
          w.webhook,
          w.info,
          w.integrations,
        ],
      });
    }
    groups.push({ label: "Account", items: [{ label: "My profile", href: "/profile", icon: "profile" }] });
    return groups;
  }

  if (!workspaceId) {
    return [
      {
        label: "Account",
        items: [
          { label: "Select workspace", href: "/select-workspace", icon: "switch" },
          { label: "My profile", href: "/profile", icon: "profile" },
        ],
      },
    ];
  }

  const w = workspaceItems(workspaceId, deadLetterCount);
  return [
    { label: "Overview", items: [w.dashboard] },
    { label: "Operations", items: [w.calls, w.usage] },
    { label: "Webhooks", items: [w.deliveries, w.deadLetter] },
    { label: "Settings", items: [w.webhook, w.info, w.integrations] },
    { label: "Account", items: [{ label: "My profile", href: "/profile", icon: "profile" }] },
  ];
}

/** The nav item whose href is the longest prefix of the pathname. */
export function activeHref(groups: NavGroup[], pathname: string): string | null {
  let best: string | null = null;
  for (const group of groups) {
    for (const item of group.items) {
      const matches = pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (matches && (!best || item.href.length > best.length)) best = item.href;
    }
  }
  return best;
}

export function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

export interface Crumb {
  label: string;
  href?: string;
}

/** Breadcrumb trail for a pathname. */
export function buildBreadcrumbs(
  pathname: string,
  opts: { role: PlatformRole; workspaceName?: string | null },
): Crumb[] {
  const segments = pathname.split("/").filter(Boolean);
  const name = opts.workspaceName || "Workspace";

  if (segments[0] === "profile") return [{ label: "My profile" }];
  if (segments[0] === "select-workspace") return [{ label: "Select workspace" }];

  if (segments[0] === "admin") {
    const root: Crumb = { label: "Platform admin", href: "/admin/dashboard" };
    if (segments[1] === "dashboard") return [root, { label: "Dashboard" }];
    if (segments[1] === "health") return [root, { label: "System health" }];
    if (segments[1] === "workspaces") {
      const list: Crumb = { label: "Workspaces", href: "/admin/workspaces" };
      if (!segments[2]) return [root, { label: "Workspaces" }];
      if (segments[2] === "new") return [root, list, { label: "Create workspace" }];
      return [root, list, { label: name }];
    }
    return [root];
  }

  if (segments[0] === "workspaces" && segments[1]) {
    const id = segments[1];
    const p = workspacePaths(id);
    const prefix: Crumb[] =
      opts.role === "admin"
        ? [
            { label: "Workspaces", href: "/admin/workspaces" },
            { label: name, href: p.adminOverview },
          ]
        : [{ label: name, href: p.dashboard }];
    const section = segments[2];
    const sub = segments[3];
    switch (section) {
      case "dashboard":
        return [...prefix, { label: "Dashboard" }];
      case "calls":
        return sub ? [...prefix, { label: "Calls", href: p.calls }, { label: "Call details" }] : [...prefix, { label: "Calls" }];
      case "usage":
        return [...prefix, { label: "Usage analytics" }];
      case "deliveries":
        if (!sub) return [...prefix, { label: "Webhook deliveries" }];
        if (sub === "dead-letter")
          return [...prefix, { label: "Webhook deliveries", href: p.deliveries }, { label: "Dead letter queue" }];
        return [...prefix, { label: "Webhook deliveries", href: p.deliveries }, { label: "Delivery details" }];
      case "settings":
        return [...prefix, { label: sub === "webhook" ? "Webhook configuration" : "Workspace information" }];
      case "integrations":
        return [...prefix, { label: "Integration guide" }];
      default:
        return prefix;
    }
  }

  return [];
}
