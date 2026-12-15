"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/endpoints";
import { queryKeys, type DateRangeKey } from "@/lib/query/keys";

export function useUsageSummary(workspaceId: string, range: DateRangeKey, enabled = true) {
  return useQuery({
    queryKey: queryKeys.usageSummary(workspaceId, range),
    queryFn: ({ signal }) => api.usage.summary(workspaceId, range, signal).then((r) => r.data),
    enabled,
  });
}

export function useUsageHistory(workspaceId: string, range: DateRangeKey, enabled = true) {
  return useQuery({
    queryKey: queryKeys.usageHistory(workspaceId, range),
    queryFn: ({ signal }) => api.usage.history(workspaceId, range, signal).then((r) => r.data),
    enabled,
  });
}
