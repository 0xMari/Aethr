"use client";

import { useState } from "react";
import { WorkspaceShell, type WorkspaceInitialState } from "@/components/workspace-shell";
import { createSearchSession, SEARCH_SESSION_KEY } from "@/lib/session-searches";
import { mockHistory, mockMessages, mockPartialResult, mockRequest, mockResult, searchMockLocations, submitMockEmpty, submitMockError, submitMockTrip } from "@/mocks/workspace";
import styles from "./mock-workspace.module.css";

const screens = [
  ["results", "Risultati completi"], ["partial", "Risultati parziali"],
  ["loading", "Ricerca in corso"], ["empty", "Nessun risultato"], ["error", "Errore di ricerca"],
  ["history", "Cronologia"], ["history-empty", "Cronologia vuota"],
  ["step-0", "01 · Partenza"], ["step-1", "02 · Destinazione"], ["step-2", "03 · Date"],
  ["step-3", "04 · Budget"], ["step-4", "05 · Travel vibe"], ["step-5", "06 · Riepilogo"],
] as const;
type Screen = typeof screens[number][0];

function Preview({ screen }: { screen: Screen }) {
  // In-memory history belongs only to this preview; resetting restores the fixtures.
  const [session] = useState(() => {
    const storage = new Map<string, string>();
    const entries = screen === "history" ? mockHistory : [];
    storage.set(SEARCH_SESSION_KEY, JSON.stringify({ version: 1, entries }));
    return createSearchSession(() => ({
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => { storage.set(key, value); },
    }));
  });
  const initial: WorkspaceInitialState = {
    request: mockRequest,
    step: screen.startsWith("step-") ? Number(screen.slice(5)) : 5,
    result: screen === "results" ? mockResult : screen === "partial" ? mockPartialResult : undefined,
    historyOpen: screen === "history" || screen === "history-empty",
    loading: screen === "loading",
    emptyMessage: screen === "empty" ? mockMessages.empty : undefined,
    errorMessage: screen === "error" ? mockMessages.error : undefined,
  };
  return <WorkspaceShell session={session} initial={initial} locations={searchMockLocations}
    search={screen === "empty" ? submitMockEmpty : screen === "error" ? submitMockError : submitMockTrip} />;
}

export function MockWorkspace() {
  const [screen, setScreen] = useState<Screen>("results");
  const [revision, setRevision] = useState(0);
  return <div className={styles.page}>
    <aside className={styles.toolbar} aria-label="Controlli anteprima mock">
      <span className={styles.badge}>MOCK</span>
      <label>Schermata
        <select value={screen} onChange={(event) => setScreen(event.target.value as Screen)}>
          {screens.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <button type="button" onClick={() => setRevision((value) => value + 1)}>Ripristina dati</button>
      <p>Dati fittizi · Modifica <code>src/mocks/workspace.json</code> · Apri un viaggio per i dettagli</p>
    </aside>
    <div className={styles.preview}><Preview key={`${screen}-${revision}`} screen={screen} /></div>
  </div>;
}
