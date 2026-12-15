"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/endpoints";
import { keepPreviousWithinWorkspace, queryKeys, type CallFilters } from "@/lib/query/keys";

export function useCalls(workspaceId: string, filters: CallFilters) {
  return useQuery({
    queryKey: queryKeys.calls(workspaceId, filters),
    queryFn: ({ signal }) => api.calls.list(workspaceId, filters, signal),
    placeholderData: (prev, prevQuery) => keepPreviousWithinWorkspace(workspaceId, prev, prevQuery),
  });
}

export function useCall(workspaceId: string, callId: string) {
  return useQuery({
    queryKey: queryKeys.call(workspaceId, callId),
    queryFn: ({ signal }) => api.calls.get(workspaceId, callId, signal).then((r) => r.data),
  });
}
