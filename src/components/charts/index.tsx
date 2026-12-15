"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/** Recharts is loaded on demand to keep it out of the initial bundle. */
const loading = () => <Skeleton className="h-[180px] w-full" />;

export const DailyVolumeChart = dynamic(() => import("./usage-charts").then((m) => m.DailyVolumeChart), {
  ssr: false,
  loading,
});
export const DailyDurationChart = dynamic(() => import("./usage-charts").then((m) => m.DailyDurationChart), {
  ssr: false,
  loading,
});
export const DirectionStackedChart = dynamic(() => import("./usage-charts").then((m) => m.DirectionStackedChart), {
  ssr: false,
  loading,
});
export { SERIES_COLORS } from "./colors";
