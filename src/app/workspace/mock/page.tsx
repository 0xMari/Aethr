import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Aethr · Workspace mock",
  robots: { index: false, follow: false },
};

export default async function MockWorkspacePage() {
  if (process.env.NODE_ENV !== "development") notFound();

  const { MockWorkspace } = await import("./mock-workspace");
  return <MockWorkspace />;
}
