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
  { href: "/", label: "Ask Copilot", description: "Get help", mark: "✦" },
  { href: "/tickets", label: "My tickets", description: "Track requests", mark: "T" },
  {
    href: "/agent",
    label: "Agent workspace",
    description: "Manage queue",
    mark: "A",
    capability: "agent",
  },
  {
    href: "/knowledge",
    label: "Knowledge",
    description: "Curate sources",
    mark: "K",
    capability: "knowledge",
  },
  {
    href: "/evaluation",
    label: "Evaluation lab",
    description: "Review quality",
    mark: "E",
  },
  {
    href: "/operations",
    label: "Operations",
    description: "Monitor health",
    mark: "O",
    capability: "operations",
  },
  {
    href: "/case-study",
    label: "Case study",
    description: "See the system story",
    mark: "C",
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
  const [identityError, setIdentityError] = useState<string>();
  const [switchingIdentity, setSwitchingIdentity] = useState(false);
  const [isPending, startTransition] = useTransition();

  async function switchIdentity(identityId: string) {
    setIdentityError(undefined);
    setSwitchingIdentity(true);
    try {
      const response = await fetch("/api/v1/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identityId }),
      });
      if (!response.ok) {
        throw new Error("Identity switch failed.");
      }
      startTransition(() => router.refresh());
    } catch (error) {
      setIdentityError(
        error instanceof Error ? error.message : "Identity switch failed.",
      );
    } finally {
      setSwitchingIdentity(false);
    }
  }

  return (
    <div className="app-frame">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-header">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              H
            </span>
            <span>
              <strong>Helpdesk</strong>
              <small>Copilot</small>
            </span>
          </div>
          <button
            type="button"
            className="sidebar-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            ×
          </button>
        </div>
        <div className="mode-chip">
          <span className="status-dot" />
          <span>
            <strong>Replay environment</strong>
            <small>Safe synthetic data</small>
          </span>
        </div>
        <nav className="main-nav" aria-label="Primary navigation">
          <p className="nav-label">Workspaces</p>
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
                aria-current={active ? "page" : undefined}
              >
                <span className="nav-mark">{item.mark}</span>
                <span className="nav-copy">
                  <strong>{item.label}</strong>
                  <small>{item.description}</small>
                </span>
                {locked ? <span className="lock-mark">restricted</span> : null}
              </Link>
            );
          })}
        </nav>
        <div className="identity-panel">
          <div className="identity-label">
            <label htmlFor="identity-select">Viewing as</label>
            <span>
              {switchingIdentity || isPending ? "Switching…" : "Demo identity"}
            </span>
          </div>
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
              <small>
                {data.identity.tenantName} · {data.identity.roles.join(" · ")}
              </small>
            </span>
          </div>
          <select
            id="identity-select"
            value={data.identity.id}
            onChange={(event) => switchIdentity(event.currentTarget.value)}
            disabled={switchingIdentity || isPending}
          >
            {data.identities.map((identity) => (
              <option key={identity.id} value={identity.id}>
                {identity.name} — {identity.roles.join("/")}
              </option>
            ))}
          </select>
          {identityError ? (
            <p className="identity-error" role="alert">
              {identityError}
            </p>
          ) : null}
        </div>
        <div className="sidebar-note">
          <span className="shield-mark">S</span>
          <p>Synthetic data only. No production actions or employer records.</p>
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
            <span aria-hidden="true">☰</span>
            <span className="sr-only">Open navigation</span>
          </button>
          <span className="mobile-title">
            <strong>Helpdesk Copilot</strong>
            <small>{data.identity.tenantName}</small>
          </span>
          <span
            className="mini-avatar"
            style={{ background: data.identity.accent }}
          >
            {data.identity.name[0]}
          </span>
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
