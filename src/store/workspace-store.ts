import { create } from "zustand";

export type WorkspaceView = "brief" | "options" | "board";
export type PlanningMode = "frame" | "compare" | "sequence";

interface WorkspaceState {
  activeView: WorkspaceView;
  planningMode: PlanningMode;
  notebookOpen: boolean;
  setActiveView: (view: WorkspaceView) => void;
  setPlanningMode: (mode: PlanningMode) => void;
  toggleNotebook: () => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  activeView: "brief",
  planningMode: "frame",
  notebookOpen: true,
  setActiveView: (view) => set({ activeView: view }),
  setPlanningMode: (mode) => set({ planningMode: mode }),
  toggleNotebook: () =>
    set((state) => ({
      notebookOpen: !state.notebookOpen,
    })),
}));
