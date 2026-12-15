"use client";

import { useEffect } from "react";

/** Put on a container whose links are deliberate exits and need no prompt. */
export const LEAVE_GUARD_EXIT = { "data-leave-guard-exit": "" } as const;

/**
 * Ask before leaving while mounted: refresh/close through beforeunload, and
 * in-app links through a capture listener that runs before next/link.
 * Browser back/forward within the app cannot be intercepted this way.
 */
export function useLeaveGuard(message: string) {
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      if (link.getAttribute("href")!.startsWith("#") || link.closest("[data-leave-guard-exit]")) return;
      // Other origins unload the page, so beforeunload already prompts.
      if (link.origin !== window.location.origin) return;
      if (!window.confirm(message)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("click", onClick, true);
    };
  }, [message]);
}
