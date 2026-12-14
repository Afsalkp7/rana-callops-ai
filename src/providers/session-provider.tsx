"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/endpoints";
import type { User } from "@/lib/api/types";

interface SessionContextValue {
  user: User;
  isAdmin: boolean;
  signingOut: boolean;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Provides the backend-verified user (resolved server-side in the
 * authenticated layout) and a logout action that wipes all cached data.
 */
export function SessionProvider({ user, children }: { user: User; children: ReactNode }) {
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);

  const logout = useCallback(async () => {
    setSigningOut(true);
    await queryClient.cancelQueries();
    queryClient.clear();
    try {
      await api.auth.logout();
    } catch {
      // The cookie is HttpOnly; if the request fails the session still expires server-side.
    }
    // Full navigation guarantees no in-memory tenant data survives.
    window.location.replace("/login?signedOut=1");
  }, [queryClient]);

  const value = useMemo(
    () => ({ user, isAdmin: user.platformRole === "admin", signingOut, logout }),
    [user, signingOut, logout],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}
