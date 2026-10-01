import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Case study",
  description:
    "How Helpdesk Copilot combines permission-aware retrieval, explicit uncertainty, and reliable human handoff.",
};

const decisions = [
  {
    number: "01",
    title: "Authorize before retrieval",
    description:
      "Tenant, publication, and department policy filter every candidate before source text can enter answer context.",
    outcome: "Restricted titles, excerpts, and citations stay absent.",
  },
  {
    number: "02",
    title: "Treat uncertainty as a product state",
    description:
      "Answers can resolve, request clarification, abstain, or move into a human handoff instead of fabricating confidence.",
    outcome: "Unsupported requests become safe, actionable tickets.",
  },
  {
    number: "03",
    title: "Bind action to confirmation",
    description:
      "Ticket confirmation binds actor, tenant, payload, nonce, expiry, hash, and idempotency key before execution.",
    outcome: "Retries return one ticket; ambiguous delivery stays pending.",
  },
];

const architecture = [
  {
    mark: "1",
    title: "Identity & policy",
    detail: "Resolve synthetic actor, tenant, roles, and department grants.",
  },
  {
    mark: "2",
    title: "Authorized retrieval",
    detail: "Match replay scenario and filter evidence before answer assembly.",
  },
  {
    mark: "3",
    title: "Answer contract",
    detail: "Return explicit state, grounded copy, citations, and next action.",
  },
  {
    mark: "4",
    title: "Reliable workflow",
    detail: "Preview, confirm, create once, and preserve uncertain outcomes.",
  },
];

const limitations = [
  "Replay mode demonstrates deterministic product behavior; it is not live model inference.",
  "Evaluation numbers come from a synthetic benchmark, not historical employer or customer outcomes.",
  "External ticket delivery is a labeled simulator; production connector ownership is deferred.",
  "Local latency checks do not establish hosted Vercel or Neon service levels.",
];

export default function CaseStudyPage() {
  return (
    <>
      <PageHeader
        eyebrow="System story"
        title="Permission-aware support, built for proof"
        description="A standalone portfolio case study showing how grounded retrieval, access control, explicit uncertainty, and reliable handoff work as one product."
        badge="Synthetic portfolio project"
      />

      <section className="case-hero" aria-labelledby="case-hero-title">
        <div className="case-hero-copy">
          <span className="case-kicker">The challenge</span>
          <h2 id="case-hero-title">
            Enterprise answers are only useful when users can trust both the
            evidence and the boundary around it.
          </h2>
          <p>
            Helpdesk Copilot explores a narrow, testable support workflow:
            answer from approved material when possible, reveal nothing when
            access is missing, and preserve context when a human must take over.
          </p>
          <div className="case-actions">
            <Link className="primary-link" href="/">
              Try the guided demo
              <span aria-hidden="true">→</span>
            </Link>
            <Link className="secondary-link" href="/evaluation">
              Review evaluation
            </Link>
          </div>
        </div>
        <div className="case-scorecard" aria-label="Project scorecard">
          <p>Selected synthetic candidate</p>
          <div>
            <span>
              <strong>93.8%</strong>
              <small>Recall@5 · 75/80</small>
            </span>
            <span>
              <strong>96.7%</strong>
              <small>Citation support · 119/123</small>
            </span>
            <span>
              <strong>0/40</strong>
              <small>Observed isolation failures</small>
            </span>
          </div>
          <footer>
            <span className="status-dot" />
            Results are synthetic, reproducible, and denominator-linked.
          </footer>
        </div>
      </section>

      <section className="case-section" aria-labelledby="architecture-title">
        <div className="case-section-heading">
          <span>Architecture</span>
          <div>
            <h2 id="architecture-title">A guarded path from question to action</h2>
            <p>
              Each stage has a narrow responsibility and keeps authorization
              independent from retrieved content.
            </p>
          </div>
        </div>
        <ol className="architecture-flow">
          {architecture.map((step) => (
            <li key={step.mark}>
              <span>{step.mark}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="case-section" aria-labelledby="decisions-title">
        <div className="case-section-heading">
          <span>Design decisions</span>
          <div>
            <h2 id="decisions-title">Three choices shape the system</h2>
            <p>
              The design favors inspectable constraints over a broad but
              difficult-to-prove assistant.
            </p>
          </div>
        </div>
        <div className="decision-grid">
          {decisions.map((decision) => (
            <article className="decision-card" key={decision.number}>
              <span>{decision.number}</span>
              <h3>{decision.title}</h3>
              <p>{decision.description}</p>
              <footer>{decision.outcome}</footer>
            </article>
          ))}
        </div>
      </section>

      <section className="case-evidence" aria-labelledby="evidence-title">
        <div>
          <span className="case-kicker">What was verified</span>
          <h2 id="evidence-title">The evidence is part of the interface</h2>
          <p>
            The project ships with a frozen 200-case synthetic benchmark,
            policy and confirmation tests, release verification, redacted
            operations data, and an explorable replay experience.
          </p>
        </div>
        <div className="evidence-links">
          <Link href="/evaluation">
            <span>E</span>
            <div>
              <strong>Evaluation lab</strong>
              <small>Configurations, denominators, and holdout results</small>
            </div>
            <b aria-hidden="true">→</b>
          </Link>
          <Link href="/operations">
            <span>O</span>
            <div>
              <strong>Operations</strong>
              <small>Redacted traces, outcomes, and pending actions</small>
            </div>
            <b aria-hidden="true">→</b>
          </Link>
          <Link href="/tickets">
            <span>T</span>
            <div>
              <strong>Ticket workflow</strong>
              <small>Confirmed handoff and identity-scoped history</small>
            </div>
            <b aria-hidden="true">→</b>
          </Link>
        </div>
      </section>

      <section className="case-section" aria-labelledby="limitations-title">
        <div className="case-section-heading">
          <span>Honest boundaries</span>
          <div>
            <h2 id="limitations-title">What this project does not claim</h2>
            <p>
              Limitations remain visible so a portfolio demo cannot be confused
              with a production deployment or historical workplace result.
            </p>
          </div>
        </div>
        <div className="limitations-grid">
          {limitations.map((limitation) => (
            <div key={limitation}>
              <span aria-hidden="true">—</span>
              <p>{limitation}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="case-next">
        <div>
          <span className="case-kicker">Next phase</span>
          <h2>Move the same invariants into a hosted replay deployment.</h2>
          <p>
            The release profile targets a single Next.js deployment, optional
            Neon PostgreSQL with pgvector, and replay mode by default. Live
            identity, inference, and connectors remain explicit later steps.
          </p>
        </div>
        <Link className="primary-link light" href="/">
          Start the five-minute demo
          <span aria-hidden="true">→</span>
        </Link>
      </section>
    </>
  );
}
