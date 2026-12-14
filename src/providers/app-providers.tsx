"use client";

import { useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Tooltip } from "radix-ui";
import { Toaster } from "sonner";
import { createQueryClient } from "@/lib/query/query-client";

let redirecting = false;

/** A 401 anywhere means the backend rejected the session: wipe state and leave. */
function handleUnauthorized(clear: () => void) {
  if (redirecting || typeof window === "undefined") return;
  redirecting = true;
  clear();
  window.location.replace("/session-expired");
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => {
    const client = createQueryClient({ onUnauthorized: () => handleUnauthorized(() => client.clear()) });
    return client;
  });

  return (
    <QueryClientProvider client={queryClient}>
      <Tooltip.Provider delayDuration={300}>
        {children}
        <Toaster
          position="top-right"
          closeButton
          toastOptions={{
            classNames: {
              toast: "!rounded-lg !border !border-border !bg-surface !text-text !shadow-overlay !font-sans",
              description: "!text-text-secondary",
            },
          }}
        />
      </Tooltip.Provider>
    </QueryClientProvider>
  );
}
