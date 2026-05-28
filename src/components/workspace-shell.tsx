"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { startTransition, type ReactNode } from "react";
import {
  useWorkspaceStore,
  type PlanningMode,
  type WorkspaceView,
} from "@/store/workspace-store";

const views: Array<{
  id: WorkspaceView;
  label: string;
  eyebrow: string;
  title: string;
  summary: string;
  bullets: string[];
  stats: Array<{ label: string; value: string }>;
}> = [
  {
    id: "brief",
    label: "Trip brief",
    eyebrow: "Frame the trip",
    title: "Capture goals before inventory enters the room.",
    summary:
      "Set traveler intent, constraints, and unknowns so later reasoning can stay grounded in context instead of search noise.",
    bullets: [
      "Separate hard constraints from soft preferences.",
      "Make time, pace, and budget trade-offs explicit.",
      "Keep assumptions visible before any recommendations appear.",
    ],
    stats: [
      { label: "Traveler intents", value: "03" },
      { label: "Constraints mapped", value: "12" },
      { label: "Open questions", value: "07" },
    ],
  },
  {
    id: "options",
    label: "Option space",
    eyebrow: "Compare routes",
    title: "Explore plausible paths without turning into a booking engine.",
    summary:
      "Use the workspace to compare directions, timing, and logic across options while staying one layer above transaction flow.",
    bullets: [
      "Organize candidate routes by reasoning quality, not by cheapest click.",
      "Surface upside, downside, and confidence for each option set.",
      "Track where intelligence should gather more evidence later.",
    ],
    stats: [
      { label: "Scenario branches", value: "05" },
      { label: "Trade-offs tagged", value: "18" },
      { label: "Signals missing", value: "04" },
    ],
  },
  {
    id: "board",
    label: "Decision board",
    eyebrow: "Sequence decisions",
    title: "Turn travel planning into a structured chain of reasoning.",
    summary:
      "Build a shared place for decisions, dependencies, and confidence notes before you plug in the heavier AI layer.",
    bullets: [
      "Sequence decisions in the order they unlock the rest of the trip.",
      "Tie every recommendation back to a visible rationale.",
      "Keep the final plan editable, inspectable, and collaborative.",
    ],
    stats: [
      { label: "Decision threads", value: "09" },
      { label: "Dependencies", value: "14" },
      { label: "Confidence score", value: "74%" },
    ],
  },
];

const planningModes: Array<{
  id: PlanningMode;
  label: string;
  description: string;
}> = [
  {
    id: "frame",
    label: "Frame",
    description: "Clarify goals, trip shape, and non-negotiables.",
  },
  {
    id: "compare",
    label: "Compare",
    description: "Lay out competing routes and timing trade-offs.",
  },
  {
    id: "sequence",
    label: "Sequence",
    description: "Map the decisions that unlock the rest of the trip.",
  },
];

const signalChips = [
  "Traveler goals",
  "Budget posture",
  "Seasonality",
  "Transit logic",
  "Pace tolerance",
  "Risk flags",
];

const noteCards = [
  {
    title: "Container first",
    body: "The workspace owns structure, state, and interaction before any planning intelligence is attached.",
  },
  {
    title: "Reasoning over retrieval",
    body: "This starter is optimized for framing, comparing, and sequencing travel decisions rather than searching inventory.",
  },
  {
    title: "UI prompt ready",
    body: "The core stack is installed, the page is interactive, and the shell is ready for the visual direction you send next.",
  },
];

const stackBadges = ["Next.js", "TypeScript", "Tailwind CSS", "Framer Motion", "Zustand"];

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function ShellCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cx(
        "rounded-[28px] border border-[color:var(--surface-border)] bg-[color:var(--surface)] shadow-[0_20px_60px_rgba(31,42,40,0.08)] backdrop-blur-xl",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function WorkspaceShell() {
  const {
    activeView,
    notebookOpen,
    planningMode,
    setActiveView,
    setPlanningMode,
    toggleNotebook,
  } = useWorkspaceStore();

  const currentView = views.find((view) => view.id === activeView) ?? views[0];

  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-4">
        <motion.header
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <ShellCard className="px-5 py-4 sm:px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.26em] text-[color:var(--muted)]">
                  Planning workspace
                </p>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight">
                  TravelCo Dashboard
                </h1>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <p className="text-sm leading-6 text-[color:var(--muted)]">
                  Frame the trip, compare options, and sequence decisions.
                </p>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center rounded-full border border-[color:var(--surface-border)] bg-white/75 px-4 py-2 text-sm font-semibold text-[color:var(--foreground)] hover:border-[color:var(--accent)]/30"
                >
                  Back to overview
                </Link>
              </div>
            </div>
          </ShellCard>
        </motion.header>

        <div className="flex flex-col gap-4 xl:grid xl:grid-cols-[240px_minmax(0,1fr)_320px]">
          <motion.aside
            initial={{ opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
          >
            <ShellCard className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.26em] text-[color:var(--muted)]">
                    TravelCo
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                    Workspace
                  </h2>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[color:var(--accent-soft)] text-lg font-semibold text-[color:var(--accent-strong)]">
                  TC
                </div>
              </div>

              <p className="mt-4 text-sm leading-6 text-[color:var(--muted)]">
                A planning environment for travel reasoning, not a booking flow.
              </p>

              <div className="mt-6 space-y-2">
                {views.map((view) => {
                  const isActive = view.id === activeView;

                  return (
                    <motion.button
                      key={view.id}
                      type="button"
                      whileHover={{ x: 4 }}
                      onClick={() =>
                        startTransition(() => {
                          setActiveView(view.id);
                        })
                      }
                      className={cx(
                        "flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left",
                        isActive
                          ? "border-transparent bg-[color:var(--accent)] text-white"
                          : "border-[color:var(--surface-border)] bg-[color:var(--surface-strong)] text-[color:var(--foreground)] hover:border-[color:var(--accent)]/30",
                      )}
                    >
                      <div>
                        <p className="text-sm font-semibold">{view.label}</p>
                        <p
                          className={cx(
                            "mt-1 text-xs",
                            isActive
                              ? "text-white/74"
                              : "text-[color:var(--muted)]",
                          )}
                        >
                          {view.eyebrow}
                        </p>
                      </div>
                      <span className="text-xs font-medium uppercase tracking-[0.2em]">
                        {view.id}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-6 rounded-3xl border border-dashed border-[color:var(--surface-border)] bg-white/50 p-4">
                <p className="text-xs font-medium uppercase tracking-[0.22em] text-[color:var(--muted)]">
                  Planning modes
                </p>

                <div className="mt-3 space-y-2">
                  {planningModes.map((mode) => {
                    const isActive = mode.id === planningMode;

                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() =>
                          startTransition(() => {
                            setPlanningMode(mode.id);
                          })
                        }
                        className={cx(
                          "w-full rounded-2xl px-3 py-3 text-left",
                          isActive
                            ? "bg-[color:var(--foreground)] text-white"
                            : "bg-transparent hover:bg-white/70",
                        )}
                      >
                        <p className="text-sm font-semibold">{mode.label}</p>
                        <p
                          className={cx(
                            "mt-1 text-xs leading-5",
                            isActive
                              ? "text-white/74"
                              : "text-[color:var(--muted)]",
                          )}
                        >
                          {mode.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </ShellCard>
          </motion.aside>

        <div className="space-y-4">
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut", delay: 0.08 }}
          >
            <ShellCard className="overflow-hidden p-6 sm:p-7">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="max-w-2xl">
                  <p className="text-xs font-medium uppercase tracking-[0.26em] text-[color:var(--muted)]">
                    AI travel workspace container
                  </p>
                  <h2 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-balance">
                    Build the product shell before the intelligence layer.
                  </h2>
                  <p className="mt-4 max-w-2xl text-base leading-7 text-[color:var(--muted)]">
                    This starter gives you a structured planning surface for
                    travel reasoning: not an OTA, not a booking platform, and
                    not an autonomous agent.
                  </p>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    "Decision support",
                    "Planning environment",
                    "Reasoning orchestration",
                    "UI prompt ready",
                  ].map((pill) => (
                    <div
                      key={pill}
                      className="rounded-full border border-[color:var(--surface-border)] bg-white/80 px-4 py-2 text-sm font-medium text-[color:var(--foreground)]"
                    >
                      {pill}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-2">
                {stackBadges.map((badge) => (
                  <span
                    key={badge}
                    className="rounded-full bg-[color:var(--accent-soft)] px-3 py-2 text-sm font-medium text-[color:var(--accent-strong)]"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            </ShellCard>
          </motion.section>

          <ShellCard className="p-6 sm:p-7">
            <div className="flex flex-col gap-5 border-b border-[color:var(--surface-border)] pb-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.26em] text-[color:var(--muted)]">
                  {currentView.eyebrow}
                </p>
                <h3 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-balance">
                  {currentView.title}
                </h3>
                <p className="mt-3 max-w-2xl text-base leading-7 text-[color:var(--muted)]">
                  {currentView.summary}
                </p>
              </div>

              <div className="rounded-3xl border border-[color:var(--surface-border)] bg-white/80 px-4 py-4">
                <p className="text-xs font-medium uppercase tracking-[0.22em] text-[color:var(--muted)]">
                  Current mode
                </p>
                <p className="mt-2 text-xl font-semibold capitalize">
                  {planningMode}
                </p>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentView.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.24, ease: "easeOut" }}
                className="grid gap-6 pt-6 lg:grid-cols-[1.35fr_0.9fr]"
              >
                <div className="space-y-4">
                  {currentView.bullets.map((bullet) => (
                    <div
                      key={bullet}
                      className="rounded-3xl border border-[color:var(--surface-border)] bg-white/72 p-5"
                    >
                      <p className="text-sm leading-7 text-[color:var(--foreground)]">
                        {bullet}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
                  {currentView.stats.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-3xl bg-[color:var(--foreground)] px-5 py-5 text-white"
                    >
                      <p className="text-xs uppercase tracking-[0.22em] text-white/64">
                        {stat.label}
                      </p>
                      <p className="mt-4 text-3xl font-semibold tracking-tight">
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </ShellCard>
        </div>

        <motion.aside
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: "easeOut", delay: 0.1 }}
        >
          <ShellCard className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.26em] text-[color:var(--muted)]">
                  Signals
                </p>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight">
                  Workspace notebook
                </h3>
              </div>

              <button
                type="button"
                onClick={toggleNotebook}
                className="rounded-full border border-[color:var(--surface-border)] bg-white/70 px-3 py-2 text-sm font-medium hover:border-[color:var(--accent)]/30"
              >
                {notebookOpen ? "Collapse" : "Expand"}
              </button>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {signalChips.map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-[color:var(--surface-border)] bg-white/70 px-3 py-2 text-sm text-[color:var(--foreground)]"
                >
                  {chip}
                </span>
              ))}
            </div>

            <AnimatePresence initial={false}>
              {notebookOpen ? (
                <motion.div
                  key="notes-open"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="overflow-hidden"
                >
                  <div className="mt-5 space-y-3">
                    {noteCards.map((card, index) => (
                      <motion.div
                        key={card.title}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.04 * index }}
                        className="rounded-3xl border border-[color:var(--surface-border)] bg-white/82 p-4"
                      >
                        <p className="text-sm font-semibold">{card.title}</p>
                        <p className="mt-2 text-sm leading-6 text-[color:var(--muted)]">
                          {card.body}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="notes-closed"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="mt-5 rounded-3xl border border-dashed border-[color:var(--surface-border)] bg-white/65 p-4"
                >
                  <p className="text-sm font-medium text-[color:var(--muted)]">
                    Notebook collapsed. Your state layer is still active.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </ShellCard>
        </motion.aside>
        </div>
      </div>
    </main>
  );
}
