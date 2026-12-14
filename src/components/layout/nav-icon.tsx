import {
  ArrowLeftRight,
  BarChart3,
  Building2,
  Code2,
  HeartPulse,
  Info,
  LayoutDashboard,
  LayoutGrid,
  OctagonAlert,
  Phone,
  SlidersHorizontal,
  UserRound,
  Webhook,
  type LucideIcon,
} from "lucide-react";
import type { NavIcon as NavIconName } from "@/lib/navigation";

const ICONS: Record<NavIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  workspaces: LayoutGrid,
  health: HeartPulse,
  overview: Building2,
  calls: Phone,
  usage: BarChart3,
  deliveries: Webhook,
  "dead-letter": OctagonAlert,
  webhook: SlidersHorizontal,
  info: Info,
  integrations: Code2,
  profile: UserRound,
  switch: ArrowLeftRight,
};

export function NavIcon({ name, className }: { name: NavIconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon className={className} aria-hidden />;
}
