"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api/endpoints";
import { keepPreviousWithinWorkspace, queryKeys, type DeliveryFilters } from "@/lib/query/keys";
import { ACTIVE_DELIVERY_STATUSES, type Delivery, type Paginated } from "@/lib/api/types";

/** Poll while any visible delivery is still moving through the pipeline. */
export const ACTIVE_POLL_MS = 5_000;

export function isActiveDelivery(delivery: Pick<Delivery, "status">): boolean {
  return ACTIVE_DELIVERY_STATUSES.includes(delivery.status);
}

export function listPollInterval(data: Paginated<Delivery> | undefined): number | false {
  return data?.data.some(isActiveDelivery) ? ACTIVE_POLL_MS : false;
}

export function useDeliveries(workspaceId: string, filters: DeliveryFilters) {
  return useQuery({
    queryKey: queryKeys.deliveries(workspaceId, filters),
    queryFn: ({ signal }) => api.deliveries.list(workspaceId, filters, signal),
    placeholderData: (prev, prevQuery) => keepPreviousWithinWorkspace(workspaceId, prev, prevQuery),
    // Polling pauses automatically when the tab is hidden (refetchIntervalInBackground=false)
    // and when the browser is offline (networkMode "online").
    refetchInterval: (query) => listPollInterval(query.state.data),
  });
}

export function useDeadLetters(workspaceId: string, filters: DeliveryFilters) {
  return useQuery({
    queryKey: queryKeys.deadLetters(workspaceId, filters),
    queryFn: ({ signal }) => api.deliveries.deadLetters(workspaceId, filters, signal),
    placeholderData: (prev, prevQuery) => keepPreviousWithinWorkspace(workspaceId, prev, prevQuery),
  });
}

export function useDelivery(workspaceId: string, deliveryId: string) {
  return useQuery({
    queryKey: queryKeys.delivery(workspaceId, deliveryId),
    queryFn: ({ signal }) => api.deliveries.get(workspaceId, deliveryId, signal).then((r) => r.data),
    refetchInterval: (query) => (query.state.data && isActiveDelivery(query.state.data) ? ACTIVE_POLL_MS : false),
  });
}

/** POST .../replay (202 Accepted). Never retried automatically. */
export function useReplayDelivery(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (deliveryId: string) => api.deliveries.replay(workspaceId, deliveryId).then((r) => r.data),
    onSuccess: () => {
      // Accepted (202) means scheduled, not delivered: status updates arrive via polling.
      toast.success("Webhook delivery scheduled for replay.", {
        description: "Status will update automatically as the worker processes it.",
      });
    },
    onSettled: (_data, _error, deliveryId) => {
      // Refresh on success and on 409 (someone else already replayed it).
      void queryClient.invalidateQueries({ queryKey: queryKeys.delivery(workspaceId, deliveryId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.deliveriesAll(workspaceId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.deadLettersAll(workspaceId) });
    },
  });
}
