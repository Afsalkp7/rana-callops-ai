"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, ChevronsUpDown, LogOut, Menu as MenuIcon, PanelLeftClose, PanelLeftOpen, UserRound } from "lucide-react";
import { Dialog, DialogTrigger, DrawerContent } from "@/components/ui/dialog";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger, Tooltip } from "@/components/ui/menu";
import { Logo, LogoMark } from "@/components/shared/logo";
import { NavIcon } from "@/components/layout/nav-icon";
import { useDeadLetterCount, useWorkspace } from "@/features/workspaces/hooks";
import { useLocalStorageFlag } from "@/hooks/use-local-storage-flag";
import { SessionProvider, useSession } from "@/providers/session-provider";
import {
  activeHref,
  buildBreadcrumbs,
  buildNavigation,
  workspaceIdFromPath,
  type NavGroup,
} from "@/lib/navigation";
import type { User } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { fullName, initials } from "@/lib/utils/format";

const COLLAPSE_KEY = "callops.sidebar.collapsed";

function roleLabel(user: User) {
  return user.platformRole === "admin" ? "Platform admin" : "Customer";
}

function Avatar({ user, className }: { user: User; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary-container text-label-md text-on-secondary-container",
        className,
      )}
      aria-hidden
    >
      {initials(user.firstName, user.lastName)}
    </span>
  );
}

function NavGroups({
  groups,
  pathname,
  collapsed,
  onNavigate,
}: {
  groups: NavGroup[];
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const current = activeHref(groups, pathname);
  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group.label} className="flex flex-col gap-0.5">
          {collapsed ? (
            <span className="mx-auto my-1 h-px w-6 bg-border" aria-hidden />
          ) : (
            <span className="px-2.5 pb-1 text-label-md text-text-muted">{group.label}</span>
          )}
          {group.items.map((item) => {
            const active = current === item.href;
            const link = (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                aria-label={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-md border px-2.5 py-1.5 text-label-lg transition-colors duration-100",
                  collapsed && "justify-center px-0",
                  active
                    ? "border-border bg-surface text-primary"
                    : "border-transparent text-text-secondary hover:bg-surface-strong hover:text-text",
                )}
              >
                <NavIcon name={item.icon} className="size-[18px] shrink-0" />
                {collapsed ? null : <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                {!collapsed && item.badge ? (
                  <span className="rounded-full bg-error-container px-1.5 py-0.5 text-label-sm tabular-nums text-on-error-container">
                    {item.badge > 99 ? "99+" : item.badge}
                    <span className="sr-only"> dead-letter deliveries</span>
                  </span>
                ) : null}
              </Link>
            );
            return collapsed ? (
              <Tooltip key={item.href} content={item.label}>
                {link}
              </Tooltip>
            ) : (
              link
            );
          })}
        </div>
      ))}
    </div>
  );
}

function WorkspaceContextCard({
  workspaceId,
  collapsed,
  onNavigate,
}: {
  workspaceId: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const { isAdmin } = useSession();
  const { data: workspace, isPending } = useWorkspace(workspaceId);
  if (collapsed) return null;
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface px-2.5 py-2">
      <div className="min-w-0">
        <p className="truncate text-label-md text-text">{isPending ? "Loading…" : (workspace?.name ?? "Workspace")}</p>
        <p className="truncate font-mono text-mono-sm text-text-muted">{workspace?.slug ?? " "}</p>
      </div>
      <Link
        href={isAdmin ? "/admin/workspaces" : "/select-workspace"}
        onClick={onNavigate}
        aria-label="Switch workspace"
        className="rounded p-1 text-text-muted hover:bg-surface-muted hover:text-primary"
      >
        <ChevronsUpDown className="size-4" aria-hidden />
      </Link>
    </div>
  );
}

function SidebarContent({
  workspaceId,
  collapsed,
  pathname,
  onNavigate,
  onToggleCollapse,
}: {
  workspaceId: string | null;
  collapsed: boolean;
  pathname: string;
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
}) {
  const { user, logout, signingOut, isAdmin } = useSession();
  const deadLetters = useDeadLetterCount(workspaceId);
  const groups = useMemo(
    () => buildNavigation({ role: user.platformRole, workspaceId, deadLetterCount: deadLetters.data }),
    [user.platformRole, workspaceId, deadLetters.data],
  );

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex min-h-0 flex-col gap-5 overflow-y-auto p-4">
        <div className={cn("flex items-center justify-between gap-2 px-1 pt-1", collapsed && "flex-col")}>
          <Link
            href={isAdmin ? "/admin/dashboard" : workspaceId ? `/workspaces/${workspaceId}/dashboard` : "/"}
            onClick={onNavigate}
            className="rounded-md"
            aria-label="CallOps home"
          >
            {collapsed ? <LogoMark /> : <Logo />}
          </Link>
          {!collapsed && isAdmin ? (
            <span className="rounded-full bg-inverse px-2 py-0.5 text-label-sm text-inverse-text">Admin</span>
          ) : null}
          {onToggleCollapse ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden rounded-md p-1 text-text-muted hover:bg-surface-strong hover:text-text lg:inline-flex"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
            >
              {collapsed ? <PanelLeftOpen className="size-4" aria-hidden /> : <PanelLeftClose className="size-4" aria-hidden />}
            </button>
          ) : null}
        </div>
        {workspaceId ? (
          <WorkspaceContextCard workspaceId={workspaceId} collapsed={collapsed} onNavigate={onNavigate} />
        ) : null}
        <nav aria-label={isAdmin ? "Platform administration navigation" : "Workspace navigation"}>
          <NavGroups groups={groups} pathname={pathname} collapsed={collapsed} onNavigate={onNavigate} />
        </nav>
      </div>
      <div
        className={cn(
          "flex items-center justify-between gap-2 border-t border-border p-4",
          collapsed && "flex-col",
        )}
      >
        <Link href="/profile" onClick={onNavigate} className="flex min-w-0 items-center gap-2.5 rounded-md">
          <Avatar user={user} />
          {collapsed ? (
            <span className="sr-only">My profile</span>
          ) : (
            <span className="min-w-0">
              <span className="block truncate text-label-md text-text">{fullName(user.firstName, user.lastName)}</span>
              <span className="block truncate text-body-sm text-text-muted">{roleLabel(user)}</span>
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => void logout()}
          disabled={signingOut}
          className="rounded-md p-1.5 text-text-muted hover:bg-surface-strong hover:text-text disabled:opacity-50"
          aria-label="Sign out"
        >
          <LogOut className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

function Header({ workspaceId, onOpenMobileNav }: { workspaceId: string | null; onOpenMobileNav: ReactNode }) {
  const pathname = usePathname();
  const { user, logout, signingOut, isAdmin } = useSession();
  const { data: workspace } = useWorkspace(workspaceId);
  const crumbs = buildBreadcrumbs(pathname, { role: user.platformRole, workspaceName: workspace?.name });

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        {onOpenMobileNav}
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex min-w-0 items-center gap-1.5 text-body-sm text-text-secondary">
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1;
              return (
                <li key={`${crumb.label}-${index}`} className={cn("flex min-w-0 items-center gap-1.5", !last && "hidden sm:flex")}>
                  {crumb.href && !last ? (
                    <Link href={crumb.href} className="truncate hover:text-text hover:underline">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={cn("truncate", last && "text-label-md text-text")} aria-current={last ? "page" : undefined}>
                      {crumb.label}
                    </span>
                  )}
                  {last ? null : <ChevronRight className="size-3.5 shrink-0" aria-hidden />}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {workspaceId || !isAdmin ? (
          <Link
            href={isAdmin ? "/admin/workspaces" : "/select-workspace"}
            className="hidden h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-label-md text-text hover:bg-surface-muted md:inline-flex"
          >
            <ChevronsUpDown className="size-3.5" aria-hidden />
            <span className="max-w-40 truncate">{workspace?.name ?? "Switch workspace"}</span>
          </Link>
        ) : null}
        <Menu>
          <MenuTrigger
            className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2"
            aria-label="Open account menu"
          >
            <Avatar user={user} />
          </MenuTrigger>
          <MenuContent>
            <MenuLabel>
              <span className="block truncate text-label-lg text-text">{fullName(user.firstName, user.lastName)}</span>
              <span className="block truncate text-body-sm text-text-muted">{user.email}</span>
              <span className="mt-1 inline-block rounded-full bg-surface-muted px-2 py-0.5 text-label-sm text-text-secondary">
                {roleLabel(user)}
              </span>
            </MenuLabel>
            <MenuSeparator />
            <MenuItem asChild>
              <Link href="/profile">
                <UserRound className="size-4" aria-hidden />
                My profile
              </Link>
            </MenuItem>
            {!isAdmin ? (
              <MenuItem asChild>
                <Link href="/select-workspace">
                  <ChevronsUpDown className="size-4" aria-hidden />
                  Switch workspace
                </Link>
              </MenuItem>
            ) : null}
            <MenuSeparator />
            <MenuItem onSelect={() => void logout()} disabled={signingOut} className="text-error">
              <LogOut className="size-4" aria-hidden />
              Sign out
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </header>
  );
}

function ShellFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { isAdmin } = useSession();
  const pathWorkspaceId = workspaceIdFromPath(pathname);
  // Customers keep their last workspace context on account pages (e.g. /profile).
  const [lastWorkspaceId, setLastWorkspaceId] = useState<string | null>(pathWorkspaceId);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useLocalStorageFlag(COLLAPSE_KEY);

  if (pathWorkspaceId && pathWorkspaceId !== lastWorkspaceId) setLastWorkspaceId(pathWorkspaceId);
  const keepContext = !isAdmin && (pathname === "/profile" || pathname.startsWith("/profile/"));
  const workspaceId = pathWorkspaceId ?? (keepContext ? lastWorkspaceId : null);

  const toggleCollapse = () => setCollapsed(!collapsed);

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[60] focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 border-r border-border bg-sidebar transition-[width] duration-200 lg:block",
          collapsed ? "w-[72px]" : "w-[248px]",
        )}
      >
        <SidebarContent
          workspaceId={workspaceId}
          collapsed={collapsed}
          pathname={pathname}
          onToggleCollapse={toggleCollapse}
        />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          workspaceId={workspaceId}
          onOpenMobileNav={
            <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
              <DialogTrigger
                className="-ml-1 rounded-md p-1.5 text-text-secondary hover:bg-surface-muted lg:hidden"
                aria-label="Open navigation"
              >
                <MenuIcon className="size-5" aria-hidden />
              </DialogTrigger>
              <DrawerContent title="Navigation">
                <SidebarContent
                  workspaceId={workspaceId}
                  collapsed={false}
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                />
              </DrawerContent>
            </Dialog>
          }
        />
        <main id="main-content" className="min-w-0 flex-1" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}

export function AppShell({ user, children }: { user: User; children: ReactNode }) {
  return (
    <SessionProvider user={user}>
      <ShellFrame>{children}</ShellFrame>
    </SessionProvider>
  );
}
