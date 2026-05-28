"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";

const panels = [
  {
    id: "overview",
    rowThree: {
      title: "Meet Aethr",
      body:
        "Aethr redefines your travel planning, empowering you to make better decisions, focus on what matters, and navigate possibilities with clarity — unlocking new ways to expolore.",
      accent: "expolore.",
    },
  },
  {
    id: "how-it-works",
    rowThree: {
      title: "Choose a direction",
      body:
        "Start with a destination, a time frame, and a budget. Aethr expands your brief into travel directions, pacing ideas, and realistic possibilities designed around the way you want to move through the world.",
      accent: "designed around the way you want to move through the world",
    },
  },
  {
    id: "decision-support",
    rowThree: {
      title: "Explore possibilities",
      body:
        "Expand your trip into different paths, compare alternatives, and move through options without losing clarity. Aethr keeps the process open and structured, so plans can evolve naturally as new directions emerge.",
      accent: "new directions",
    },
  },
  {
    id: "planning",
    rowThree: {
      title: "Shape the journey",
      body:
        "Travel planning is rarely about finding one perfect answer. Aethr helps you balance timing, cost, atmosphere, and experience inside a workspace designed to make complex decisions feel calm, flexible, and human.",
      accent: "calm, flexible, and human.",
    },
  },
] as const;

function AccentedBody({ panelIndex }: { panelIndex: number }) {
  const panel = panels[panelIndex] ?? panels[0];
  const accentIndex = panel.rowThree.body.lastIndexOf(panel.rowThree.accent);

  if (accentIndex < 0) {
    return <>{panel.rowThree.body}</>;
  }

  return (
    <>
      {panel.rowThree.body.slice(0, accentIndex)}
      <span className="text-[color:var(--accent2)]">
        {panel.rowThree.body.slice(accentIndex)}
      </span>
    </>
  );
}

function DesktopRowOne() {
  return (
    <>
      <h1 className="text-2xl font-600">Aethr</h1>
      <div />
      <div />
      <div />
      <div />
      <Link href="/workspace" className="text-l text-right font-medium">
        start planning
      </Link>
    </>
  );
}

function DesktopRowTwo() {
  return (
    <>
      <div />
      <div />
      <div />
      <div />
      <div />
      <div className="relative">
        <div className="absolute right-3 top-3 flex flex-col items-end">
          <p className="text-[0.68rem] font-medium uppercase tracking-[0.22em] text-[color:var(--muted)]">
            scroll
          </p>
          <span className="mt-2 text-3xl leading-none">↓</span>
        </div>
      </div>
    </>
  );
}

function DesktopRowThree({ panelIndex }: { panelIndex: number }) {
  const panel = panels[panelIndex] ?? panels[0];

  return (
    <>
      <div className="col-span-3 flex h-full flex-col">
        <h1 className="mt-auto pb-0 text-6xl leading-[0.9] tracking-[-0.04em] sm:text-7xl md:text-8xl lg:text-9xl xl:text-[10rem]">
          {panel.rowThree.title}
        </h1>
      </div>

      <div className="col-span-3 flex flex-col">
        <p className="mt-auto max-w-[99%] pb-0 text-l font-400 leading-[1.5] tracking-[-0.03em] sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl">
          <AccentedBody panelIndex={panelIndex} />
        </p>
      </div>
    </>
  );
}

function MobileFrame({ panelIndex }: { panelIndex: number }) {
  const panel = panels[panelIndex] ?? panels[0];

  return (
    <div className="grid h-[100svh] grid-cols-2 grid-rows-[auto_auto_minmax(0,1fr)] gap-3 p-4 md:hidden">
      <h1 className="text-2xl font-600">Aethr</h1>
      <Link href="/workspace" className="text-l text-right font-medium">
        start planning
      </Link>

      <div />
      <div className="flex items-start justify-end">
        <div className="flex flex-col items-end">
          <p className="text-[0.68rem] font-medium uppercase tracking-[0.22em] text-[color:var(--muted)]">
            scroll
          </p>
          <span className="mt-2 text-3xl leading-none">↓</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`mobile-row-three-${panel.id}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="col-span-2 grid min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-3"
        >
          <div className="flex min-h-0 flex-col">
            <h1 className="mt-auto max-w-[8ch] pb-0 text-6xl leading-[0.9] tracking-[-0.04em] sm:text-7xl">
              {panel.rowThree.title}
            </h1>
          </div>

          <div className="flex min-h-0 flex-col">
            <p className="mt-auto max-w-[99%] pb-0 text-xl leading-[1.45] tracking-[-0.03em] sm:text-2xl">
              <AccentedBody panelIndex={panelIndex} />
            </p>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function DesktopFrame({
  panelIndex,
  prefersReducedMotion,
}: {
  panelIndex: number;
  prefersReducedMotion: boolean;
}) {
  return (
    <div className="hidden h-[100svh] grid-cols-6 grid-rows-[1fr_1fr_1.9fr] gap-3 p-4 md:grid">
      <DesktopRowOne />
      <DesktopRowTwo />

      <AnimatePresence mode="wait">
        <motion.div
          key={`desktop-row-three-${panelIndex}`}
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -12 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.22, ease: "easeOut" as const }
          }
          className="col-span-6 grid grid-cols-6 gap-3"
        >
          <DesktopRowThree panelIndex={panelIndex} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function LandingPage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [activePanel, setActivePanel] = useState(0);

  const syncPanel = useEffectEvent(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const viewportHeight = window.innerHeight || 1;
    const top = window.scrollY + container.getBoundingClientRect().top;
    const offset = window.scrollY - top;
    const nextIndex = Math.min(
      panels.length - 1,
      Math.max(0, Math.floor(offset / viewportHeight + 0.5)),
    );

    setActivePanel((current) => (current === nextIndex ? current : nextIndex));
  });

  useEffect(() => {
    syncPanel();

    window.addEventListener("scroll", syncPanel, { passive: true });
    window.addEventListener("resize", syncPanel);

    return () => {
      window.removeEventListener("scroll", syncPanel);
      window.removeEventListener("resize", syncPanel);
    };
  }, []);

  return (
    <main className="min-h-screen">
      <div
        ref={containerRef}
        className="relative"
        style={{ height: `${panels.length * 100}svh` }}
      >
        <div className="sticky top-0">
          <MobileFrame panelIndex={activePanel} />
          <DesktopFrame
            panelIndex={activePanel}
            prefersReducedMotion={Boolean(prefersReducedMotion)}
          />
        </div>
      </div>
    </main>
  );
}
