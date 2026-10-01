import { PageHeader } from "@/components/page-header";
import { getCurrentIdentity } from "@/lib/server/auth";
import { getOperationsData } from "@/lib/server/dashboard";

export default async function OperationsPage() {
  const identity = await getCurrentIdentity();
  const data = await getOperationsData(identity);

  return (
    <>
      <PageHeader
        eyebrow="Observable operations"
        title="Operations dashboard"
        description="Redacted health, outcome states, and audit evidence for the active tenant."
      />
      {!data.allowed ? (
        <div className="restricted-state">
          <span>O</span>
          <h2>Tenant admin role required</h2>
          <p>
            Operations metrics and traces are tenant-scoped. Switch to the
            synthetic admin identity to inspect redacted operational data.
          </p>
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <span>p50 latency</span>
              <strong>{data.metrics.p50LatencyMs} ms</strong>
              <small>Recorded replay requests</small>
            </div>
            <div className="stat-card">
              <span>p95 latency</span>
              <strong>{data.metrics.p95LatencyMs} ms</strong>
              <small>Below 10 s release target</small>
            </div>
            <div className="stat-card">
              <span>Error rate</span>
              <strong>{data.metrics.errorRate}%</strong>
              <small>Redacted request summaries</small>
            </div>
            <div className="stat-card">
              <span>Pending actions</span>
              <strong>{data.metrics.pendingActions}</strong>
              <small>Awaiting connector verification</small>
            </div>
          </div>
          <section className="workspace-grid">
            <div className="panel-card">
              <div className="card-header">
                <div>
                  <h2>Tenant audit trail</h2>
                  <p>Event metadata only; prompts and source text are redacted.</p>
                </div>
              </div>
              {data.auditEvents.length ? (
                <ul className="audit-list">
                  {data.auditEvents.map((event) => (
                    <li key={event.id}>
                      <time>{new Date(event.createdAt).toLocaleTimeString()}</time>
                      <strong>{event.action}</strong>
                      <p>{event.detail}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="empty-evidence">
                  <h3>No runtime events yet</h3>
                  <p>
                    Ask Copilot or confirm a ticket to populate the tenant audit
                    trail.
                  </p>
                </div>
              )}
            </div>
            <aside className="side-stack">
              <div className="info-card">
                <h3>Outcome distribution</h3>
                <div className="metric-bar">
                  <div className="metric-label">
                    <span>Answered</span>
                    <strong>{data.metrics.answered}%</strong>
                  </div>
                  <div className="metric-track">
                    <div
                      className="metric-fill"
                      style={{ width: `${data.metrics.answered}%` }}
                    />
                  </div>
                </div>
                <div className="metric-bar">
                  <div className="metric-label">
                    <span>Abstained</span>
                    <strong>{data.metrics.abstained}%</strong>
                  </div>
                  <div className="metric-track">
                    <div
                      className="metric-fill orange"
                      style={{ width: `${data.metrics.abstained}%` }}
                    />
                  </div>
                </div>
                <div className="metric-bar">
                  <div className="metric-label">
                    <span>Clarification</span>
                    <strong>{data.metrics.clarification}%</strong>
                  </div>
                  <div className="metric-track">
                    <div
                      className="metric-fill"
                      style={{ width: `${data.metrics.clarification}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="info-card">
                <h3>Data minimization</h3>
                <p>
                  Logs retain request IDs, state transitions, timings, and
                  resource references—not answer text or restricted excerpts.
                </p>
              </div>
            </aside>
          </section>
        </>
      )}
    </>
  );
}
