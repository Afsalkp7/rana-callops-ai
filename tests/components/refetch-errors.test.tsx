import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { SystemHealth } from "@/features/health/system-health";
import { WorkspaceGate } from "@/features/workspaces/workspace-context";
import { api } from "@/lib/api/endpoints";
import { normalizeApiError } from "@/lib/api/errors";
import type { Workspace } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

vi.mock("next/navigation", () => ({ useParams: () => ({}), useRouter: () => ({}), usePathname: () => "/" }));
vi.mock("@/providers/session-provider", () => ({ useSession: () => ({ isAdmin: true }) }));

const ID = "a".repeat(24);
let client: QueryClient;

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
});

const show = (ui: ReactNode) => render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);

async function openWorkspace(refetchStatus: number) {
  client.setQueryData(queryKeys.workspace(ID), { id: ID } as Workspace);
  vi.spyOn(api.workspaces, "get").mockRejectedValue(normalizeApiError(refetchStatus, null));
  show(<WorkspaceGate workspaceId={ID}><input aria-label="unsaved" /></WorkspaceGate>);
  const input = screen.getByLabelText("unsaved");
  await act(() => client.refetchQueries({ queryKey: queryKeys.workspace(ID) }));
  await waitFor(() => expect(client.getQueryState(queryKeys.workspace(ID))?.status).toBe("error"));
  return input;
}

it("keeps the workspace page mounted when a background refetch fails", async () => {
  const input = await openWorkspace(503);
  expect(screen.getByLabelText("unsaved")).toBe(input);
});

it.each([403, 404])("removes the workspace page when a refetch returns %i", async (status) => {
  await openWorkspace(status);
  await waitFor(() => expect(screen.queryByLabelText("unsaved")).not.toBeInTheDocument());
});

it("stops reporting healthy services once the health check fails", async () => {
  client.setQueryData(queryKeys.health(), { status: "healthy", services: { mongodb: "up", redis: "up" } });
  vi.spyOn(api, "health").mockRejectedValue(normalizeApiError(502, null));
  // useHealth retries once; skip the back-off wait.
  client.setQueryDefaults(queryKeys.health(), { retryDelay: 0 });
  show(<SystemHealth />);
  expect(screen.getByText("All systems operational")).toBeInTheDocument();
  await act(() => client.refetchQueries({ queryKey: queryKeys.health() }));
  await waitFor(() => expect(screen.getAllByText("Unknown")).toHaveLength(2));
  expect(screen.queryByText("All systems operational")).not.toBeInTheDocument();
});
