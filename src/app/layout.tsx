import type { Metadata } from "next";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  title: "Aethr",
  description:
    "An AI-assisted travel planning workspace for decision support and reasoning orchestration.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased `${spaceGrotesk.variable} ${manrope.variable}`">
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
        <Analytics/>
      </body>
    </html>
  );
}
