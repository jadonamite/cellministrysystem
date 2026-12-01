"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

// Reads something only the browser knows (storage, device features) without a render flash or a
// hydration mismatch: the server render gets `fallback`, the browser gets the real value.
export function useBrowserValue<T>(read: () => T, fallback: T): T {
  return useSyncExternalStore(never, read, () => fallback);
}
