# Architecture

## Release profile

The deployed profile is one Next.js TypeScript project on Vercel with Node.js
Route Handlers and an optional Neon PostgreSQL database. Replay mode is the
public default. Local Python tools prepare knowledge and evaluation artifacts;
there is no persistent Python service.

```text
Browser
  → Next.js Server Components / Route Handlers
    → server-resolved synthetic identity
      → policy filter
        → deterministic replay retrieval
          → answer validator / explicit abstention
            → authorized citations

Ticket draft
  → exact payload preview
    → nonce + expiry + payload hash confirmation
      → idempotency record + ticket + outbox in one transaction
        → labeled connector simulator
```

## Trust boundaries

The browser may choose a known synthetic identity only while replay demo
switching is enabled. It never supplies authoritative tenant IDs, roles, or
departments. The server resolves those attributes from the identity record.

Knowledge text is untrusted evidence. It can support an answer but cannot grant
access, select tools, authorize a ticket, or change a workflow state.

Every public Route Handler resolves identity and performs resource-specific
authorization. Authenticated responses use `private, no-store`.

## Retrieval

The portfolio build uses deterministic keyword-to-scenario replay. The
PostgreSQL profile supports:

1. tenant and department filtering before search;
2. dense similarity over pgvector;
3. lexical ranking over generated `tsvector`;
4. optional reranking;
5. evidence selection and abstention;
6. an access check immediately before source display.

This ordering prevents unauthorized chunks from entering the prompt or trace.

## Persistence

The checked-in UI runs without infrastructure using a process-local demo store.
The migration-ready relational model separates tenants, memberships, documents,
immutable versions, chunks, conversations, citations, drafts, tickets,
idempotency records, outbox events, feedback, evaluations, and audits.

Tenant IDs are present on security-sensitive tables. Row-level security is a
secondary containment layer; application policy remains mandatory.

## Failure semantics

- No matching approved evidence → `insufficient_evidence`.
- Missing detail required to select a safe answer → `clarification_needed`.
- Dependency outage → `service_unavailable`.
- Connector timeout after ticket commit → ticket remains `queued` with
  `simulated_pending`; do not blindly create another ticket.
- Edited, expired, actor-mismatched, or nonce-mismatched draft → confirmation
  fails closed.

## Deferred integrations

Real Entra ID, privileged account actions, production ticket connectors,
Teams/LINE channels, billing, arbitrary browsing, voice, fine-tuning,
Kubernetes, and local hosted models are outside release one.
