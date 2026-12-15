"use client";

import { toast } from "sonner";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/endpoints";
import { queryKeys, type WorkspaceListFilters } from "@/lib/query/keys";
import type { WebhookConfig, Workspace } from "@/lib/api/types";

export function useWorkspace(workspaceId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.workspace(workspaceId ?? ""),
    queryFn: ({ signal }) => api.workspaces.get(workspaceId!, signal).then((r) => r.data),
    enabled: Boolean(workspaceId),
  });
}

export function useWorkspaces(filters: WorkspaceListFilters, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.workspaces(filters),
    queryFn: ({ signal }) => api.workspaces.list(filters, signal),
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
  });
}

export function useDeadLetterCount(workspaceId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.deadLetters(workspaceId ?? "", { page: 1, limit: 1 }),
    queryFn: ({ signal }) => api.deliveries.deadLetters(workspaceId!, { page: 1, limit: 1 }, signal),
    enabled: Boolean(workspaceId),
    select: (r) => r.pagination.total,
  });
}

export function useUpdateWebhook(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: Partial<Omit<WebhookConfig, "updatedAt">>) =>
      api.workspaces.updateWebhook(workspaceId, changes).then((r) => r.data),
    onSuccess: (workspace: Workspace) => {
      queryClient.setQueryData(queryKeys.workspace(workspaceId), workspace);
      toast.success("Webhook configuration saved.");
      void queryClient.invalidateQueries({ queryKey: queryKeys.workspacesAll() });
    },
  });
}
