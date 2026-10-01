"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type ShellData = {
  identity: {
    id: string;
    name: string;
    nameZh: string;
    tenantName: string;
    roles: string[];
    accent: string;
  };
  identities: Array<{
    id: string;
    name: string;
    nameZh: string;
    tenantName: string;
    roles: string[];
    accent: string;
  }>;
  capabilities: {
    agent: boolean;
    knowledge: boolean;
    operations: boolean;
  };
};

const navItems = [
  { href: "/", label: "Ask Copilot", mark: "✦" },
  { href: "/tickets", label: "My tickets", mark: "T" },
  { href: "/agent", label: "Agent workspace", mark: "A", capability: "agent" },
  {
    href: "/knowledge",
    label: "Knowledge",
    mark: "K",
    capability: "knowledge",
  },
  { href: "/evaluation", label: "Evaluation lab", mark: "E" },
  {
    href: "/operations",
    label: "Operations",
    mark: "O",
    capability: "operations",
  },
] as const;

export function AppShell({
  data,
  children,
}: {
  data: ShellData;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  async function switchIdentity(identityId: string) {
    await fetch("/api/v1/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identityId }),
    });
    startTransition(() => router.refresh());
  }

  return (
    <div className="app-frame">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            H
          </span>
          <span>
            <strong>Helpdesk</strong>
            <small>Copilot</small>
          </span>
        </div>
        <div className="mode-chip">
          <span className="status-dot" />
          Recorded scenarios
        </div>
        <nav className="main-nav" aria-label="Primary navigation">
          <p className="nav-label">Workspace</p>
          {navItems.map((item) => {
            const capability = "capability" in item ? item.capability : null;
            const locked =
              capability &&
              !data.capabilities[capability as keyof typeof data.capabilities];
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                href={item.href}
                className={`nav-item ${active ? "nav-active" : ""} ${
                  locked ? "nav-locked" : ""
                }`}
                key={item.href}
                onClick={() => setMobileOpen(false)}
              >
                <span className="nav-mark">{item.mark}</span>
                <span>{item.label}</span>
                {locked ? <span className="lock-mark">restricted</span> : null}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-note">
          <strong>Synthetic portfolio demo</strong>
          <p>No employer data, production accounts, or autonomous actions.</p>
        </div>
        <div className="identity-panel">
          <label htmlFor="identity-select">Demo identity</label>
          <div className="identity-row">
            <span
              className="avatar"
              style={{ background: data.identity.accent }}
              aria-hidden="true"
            >
              {data.identity.name
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </span>
            <span className="identity-copy">
              <strong>{data.identity.name}</strong>
              <small>{data.identity.roles.join(" · ")}</small>
            </span>
          </div>
          <select
            id="identity-select"
            value={data.identity.id}
            onChange={(event) => switchIdentity(event.currentTarget.value)}
            disabled={isPending}
          >
            {data.identities.map((identity) => (
              <option key={identity.id} value={identity.id}>
                {identity.name} — {identity.roles.join("/")}
              </option>
            ))}
          </select>
        </div>
      </aside>
      <div className="app-main">
        <header className="mobile-bar">
          <button
            type="button"
            className="menu-button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label="Toggle navigation"
          >
            Menu
          </button>
          <span>Helpdesk Copilot</span>
          <span className="mini-avatar">{data.identity.name[0]}</span>
        </header>
        <main className="content-shell">{children}</main>
      </div>
      {mobileOpen ? (
        <button
          className="sidebar-scrim"
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
      ) : null}
    </div>
  );
}
