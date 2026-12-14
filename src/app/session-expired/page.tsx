import type { Metadata } from "next";
import { SessionExpiredView } from "@/features/auth/session-expired-view";

export const metadata: Metadata = { title: "Session expired" };

/** S23 — Session expired. */
export default function SessionExpiredPage() {
  return <SessionExpiredView />;
}
