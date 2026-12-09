"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createSearchSession, EMPTY_SEARCH_SESSION } from "@/lib/session-searches";

export const searchSession = createSearchSession(() => typeof window === "undefined" ? undefined : window.sessionStorage);

export function useSearchSession() {
  const snapshot = useSyncExternalStore(searchSession.subscribe, searchSession.getSnapshot, () => EMPTY_SEARCH_SESSION);
  useEffect(() => { searchSession.hydrate(); }, []);
  return snapshot;
}
