"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const EVENT = "vnn:screen-option";

/**
 * A per-browser Screen Options setting (saved in localStorage), shared live between
 * every component that reads the same key, e.g. the Screen Options panel and the boxes it toggles.
 */
export function useScreenOption<T>(key: string, fallback: T): [T, (value: T) => void] {
  const storageKey = `vnn:screen:${key}`;

  const subscribe = useCallback(
    (onChange: () => void) => {
      const onCustom = (e: Event) => {
        if ((e as CustomEvent<string>).detail === storageKey) onChange();
      };
      window.addEventListener(EVENT, onCustom);
      window.addEventListener("storage", onChange);
      return () => {
        window.removeEventListener(EVENT, onCustom);
        window.removeEventListener("storage", onChange);
      };
    },
    [storageKey],
  );

  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(storageKey),
    () => null,
  );

  const fallbackJson = JSON.stringify(fallback);
  const value = useMemo<T>(() => {
    const source = raw ?? fallbackJson;
    try {
      return JSON.parse(source) as T;
    } catch {
      return JSON.parse(fallbackJson) as T;
    }
  }, [raw, fallbackJson]);

  const setValue = useCallback(
    (next: T) => {
      localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(EVENT, { detail: storageKey }));
    },
    [storageKey],
  );

  return [value, setValue];
}
