import type { Metadata } from "next";
import { Manrope, Source_Sans_3 } from "next/font/google";

import { AppShell } from "@/components/app-shell";
import { getCurrentIdentity } from "@/lib/server/auth";
import { getShellData } from "@/lib/server/dashboard";

import "./globals.css";

const display = Manrope({
  variable: "--font-display",
  subsets: ["latin"],
});

const body = Source_Sans_3({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Helpdesk Copilot",
    template: "%s · Helpdesk Copilot",
  },
  description:
    "Permission-aware enterprise support with evidence-linked answers and reliable human handoff.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const identity = await getCurrentIdentity();
  const shellData = getShellData(identity);

  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <AppShell data={shellData}>{children}</AppShell>
      </body>
    </html>
  );
}
