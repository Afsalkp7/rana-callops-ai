import type { Metadata } from "next";
import { WorkspaceDashboard } from "@/features/dashboard/workspace-dashboard";

export const metadata: Metadata = { title: "Dashboard" };

/** S09 — Workspace dashboard. */
export default function DashboardPage() {
  return <WorkspaceDashboard />;
}
