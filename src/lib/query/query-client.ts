import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError, isNonRetryable } from "@/lib/api/errors";

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: {
      /** A 401 here means bad credentials, not an expired session (login). */
      skipAuthRedirect?: boolean;
    };
  }
}

export interface QueryClientHandlers {
  onUnauthorized: () => void;
}

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (isNonRetryable(error)) return false;
  return failureCount < 2;
}

function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.kind === "unauthorized";
}

export function createQueryClient(handlers: QueryClientHandlers): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (isUnauthorized(error)) handlers.onUnauthorized();
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _result, mutation) => {
        if (mutation.meta?.skipAuthRedirect) return;
        if (isUnauthorized(error)) handlers.onUnauthorized();
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: true,
        refetchIntervalInBackground: false,
      },
      mutations: {
        // Never automatically retry non-idempotent operations.
        retry: false,
      },
    },
  });
}
