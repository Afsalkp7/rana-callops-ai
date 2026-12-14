"use client";

import { useCallback, useSyncExternalStore } from "react";

const EVENT = "callops:local-flag";

function read(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

/**
 * Boolean UI preference persisted per browser (e.g. sidebar collapsed).
 * Never used for sensitive or tenant data. Falls back to `false` when
 * storage is unavailable.
 */
export function useLocalStorageFlag(key: string): [boolean, (value: boolean) => void] {
  const subscribe = useCallback((onChange: () => void) => {
    window.addEventListener("storage", onChange);
    window.addEventListener(EVENT, onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener(EVENT, onChange);
    };
  }, []);

  const value = useSyncExternalStore(subscribe, () => read(key), () => false);

  const setValue = useCallback(
    (next: boolean) => {
      try {
        window.localStorage.setItem(key, next ? "1" : "0");
      } catch {
        // Storage unavailable; preference is not persisted.
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );

  return [value, setValue];
}
