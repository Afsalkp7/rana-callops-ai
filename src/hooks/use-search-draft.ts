"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Text input state for a search term stored in the URL. Typing is committed
 * after a pause; changes made to the URL elsewhere (back/forward, sidebar
 * links) replace the draft instead of being overwritten by it.
 */
export function useSearchDraft(urlValue: string | undefined, onCommit: (value: string | null) => void, delayMs = 350) {
  const current = urlValue ?? "";
  const [draft, setDraft] = useState(current);
  /** Last term this input sent to, or adopted from, the URL. */
  const [committed, setCommitted] = useState(current);
  const [seenUrl, setSeenUrl] = useState(current);

  if (current !== seenUrl) {
    setSeenUrl(current);
    // Differs from our own commit, so the change came from outside.
    if (current !== committed) {
      setCommitted(current);
      setDraft(current);
    }
  }

  const term = draft.trim();
  useEffect(() => {
    if (term === committed) return;
    const timer = setTimeout(() => {
      setCommitted(term);
      onCommit(term || null);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [term, committed, onCommit, delayMs]);

  /** Empty the input without committing; the caller updates the URL itself. */
  const clear = useCallback(() => {
    setDraft("");
    setCommitted("");
  }, []);

  return { draft, setDraft, clear };
}
