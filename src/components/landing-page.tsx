"use client";

import Link from "next/link";
import { motion } from "framer-motion";

const navItems = ["Product", "Features", "Pricing", "Resources"];

const steps = [
  {
    title: "Add your trip brief",
    body: "Start with the destination, dates, constraints, and whatever matters most for the trip.",
  },
  {
    title: "Review your options",
    body: "Compare routes, timing, and trade-offs in one place before making any decisions.",
  },
  {
    title: "Build the plan",
    body: "Move into the workspace and turn the trip into a structured planning flow.",
  },
];

export function LandingPage() {
  return (
    <main className="min-h-screen">
      <div className="grid h-screen grid-cols-6 grid-row-3 gap-3 p-4">
        <h1 className="border border-red-500/50 text-2xl font-600">Aethr</h1>
        <div className="border border-red-500/50">1</div>
        <div className="border border-red-500/50">1</div>
        <div className="border border-red-500/50">1</div>
        <div className="border border-red-500/50">1</div>
        <h1 className="border border-red-500/50 text-l font-medium text-right">start planning</h1>
        <div className="border border-blue-600/50">2</div>
        <div className="border border-blue-600/50">2</div>
        <div className="border border-blue-600/50">2</div>
        <div className="border border-blue-600/50">2</div>
        <div className="border border-blue-600/50">2</div>
        <div className="border border-blue-600/50 font-bold text-xl text-right">↓</div>
        <div className="border border-green-500/50 col-span-3  h-full flex flex-col">
          <h1 className="mt-auto pb-0 text-6xl sm:text-7xl md:text-8xl lg:text-9xl xl:text-[10rem] leading-[0.9] tracking-[-0.04em]">
            Meet Aethr
          </h1>
        </div>
        <div className="border border-green-500/50 col-span-3 flex flex-col">
          <p className="mt-auto max-w-[99%] font-400 pb-0 text-l sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl leading-[1.5] tracking-[-0.03em]">
            Aethr redefines your travel planning, empowering you to make better decisions, 
            focus on what matters, and navigate possibilities with clarity — 
            unlocking new ways to <span className="text-[color:var(--accent2)]">expolore.</span>
          </p>
        </div>

      </div>
    </main>
  );
}
