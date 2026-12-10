"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createSearchSession, EMPTY_SEARCH_SESSION } from "@/lib/session-searches";

export const searchSession = createSearchSession(() => typeof window === "undefined" ? undefined : window.sessionStorage);

export function useSearchSession(session = searchSession) {
  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot, () => EMPTY_SEARCH_SESSION);
  useEffect(() => { session.hydrate(); }, [session]);
  return snapshot;
}
