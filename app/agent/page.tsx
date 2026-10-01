import { PageHeader } from "@/components/page-header";
import { getCurrentIdentity } from "@/lib/server/auth";
import { getAgentPageData } from "@/lib/server/dashboard";

export default async function AgentPage() {
  const identity = await getCurrentIdentity();
  const data = await getAgentPageData(identity);

  return (
    <>
      <PageHeader
        eyebrow="Human support"
        title="Agent workspace"
        description="Prioritize authorized queues with the original question, evidence, and attempted steps."
      />
      {!data.allowed ? (
        <div className="restricted-state">
          <span>A</span>
          <h2>Agent role required</h2>
          <p>
            Being an employee does not grant queue access. Switch to a
            synthetic agent identity to inspect the department-scoped
            workspace.
          </p>
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <span>Authorized queue</span>
              <strong>{data.tickets.length}</strong>
              <small>Tenant and department filtered</small>
            </div>
            <div className="stat-card">
              <span>High priority</span>
              <strong>
                {
                  data.tickets.filter((ticket) =>
                    ["high", "urgent"].includes(ticket.priority),
                  ).length
                }
              </strong>
              <small>Review first</small>
            </div>
            <div className="stat-card">
              <span>In progress</span>
              <strong>
                {
                  data.tickets.filter(
                    (ticket) => ticket.status === "in_progress",
                  ).length
                }
              </strong>
              <small>Ownership recorded</small>
            </div>
            <div className="stat-card">
              <span>Pending connector</span>
              <strong>
                {
                  data.tickets.filter(
                    (ticket) =>
                      ticket.connectorState === "simulated_pending",
                  ).length
                }
              </strong>
              <small>No blind retry</small>
            </div>
          </div>
          <section className="workspace-grid">
            <div className="panel-card">
              <div className="card-header">
                <div>
                  <h2>Department queue</h2>
                  <p>Agent role alone never opens every department.</p>
                </div>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Request</th>
                      <th>Requester</th>
                      <th>Context</th>
                      <th>Priority</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.tickets.map((ticket) => (
                      <tr key={ticket.id}>
                        <td>
                          <span className="cell-title">
                            {ticket.displayId} · {ticket.summary}
                          </span>
                          <span className="cell-subtitle">
                            {ticket.escalationReason ??
                              "Direct service request"}
                          </span>
                        </td>
                        <td>{ticket.requesterName}</td>
                        <td>{ticket.attemptedSteps.length} attempted steps</td>
                        <td>
                          <span
                            className={`priority-pill ${ticket.priority}`}
                          >
                            {ticket.priority}
                          </span>
                        </td>
                        <td>
                          <span className={`status-pill ${ticket.status}`}>
                            {ticket.status.replaceAll("_", " ")}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <aside className="side-stack">
              <div className="info-card">
                <h3>Handoff packet</h3>
                <ul>
                  <li>Original user question</li>
                  <li>Explicit escalation reason</li>
                  <li>Authorized evidence references</li>
                  <li>Steps already attempted</li>
                  <li>Connector verification state</li>
                </ul>
              </div>
              <div className="info-card">
                <h3>Fail closed</h3>
                <p>
                  Unauthorized source text, history, and tickets never enter
                  the agent view.
                </p>
              </div>
            </aside>
          </section>
        </>
      )}
    </>
  );
}
