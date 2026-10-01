import { PageHeader } from "@/components/page-header";
import { getCurrentIdentity } from "@/lib/server/auth";
import { getTicketsPageData } from "@/lib/server/dashboard";

export default async function TicketsPage() {
  const identity = await getCurrentIdentity();
  const tickets = await getTicketsPageData(identity);

  return (
    <>
      <PageHeader
        eyebrow="Employee workspace"
        title="My tickets"
        description="Follow every handoff from confirmed draft to resolution."
        badge={`${tickets.length} visible`}
      />
      <div className="stats-grid">
        <div className="stat-card">
          <span>Open tickets</span>
          <strong>
            {
              tickets.filter(
                (ticket) => !["resolved", "closed"].includes(ticket.status),
              ).length
            }
          </strong>
          <small>Across authorized departments</small>
        </div>
        <div className="stat-card">
          <span>Awaiting action</span>
          <strong>
            {
              tickets.filter((ticket) =>
                ["queued", "submitted"].includes(ticket.status),
              ).length
            }
          </strong>
          <small>Clear ownership and state</small>
        </div>
        <div className="stat-card">
          <span>Simulated connectors</span>
          <strong>
            {
              tickets.filter((ticket) =>
                ticket.connectorState.startsWith("simulated"),
              ).length
            }
          </strong>
          <small>Never presented as production</small>
        </div>
        <div className="stat-card">
          <span>Closed loop</span>
          <strong>
            {
              tickets.filter((ticket) =>
                ["resolved", "closed"].includes(ticket.status),
              ).length
            }
          </strong>
          <small>Resolution retained for review</small>
        </div>
      </div>
      <section className="workspace-grid">
        <div className="panel-card">
          <div className="card-header">
            <div>
              <h2>Visible requests</h2>
              <p>Requester, tenant, and department policies are enforced.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Connector</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <span className="cell-title">{ticket.displayId}</span>
                      <span className="cell-subtitle">{ticket.summary}</span>
                    </td>
                    <td>{ticket.category}</td>
                    <td>
                      <span className={`priority-pill ${ticket.priority}`}>
                        {ticket.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`status-pill ${ticket.status}`}>
                        {ticket.status.replaceAll("_", " ")}
                      </span>
                    </td>
                    <td>{ticket.connectorState.replaceAll("_", " ")}</td>
                    <td>{new Date(ticket.updatedAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <aside className="side-stack">
          <div className="info-card">
            <h3>Confirmation boundary</h3>
            <p>
              Copilot can prepare a draft, but a ticket exists only after the
              actor confirms the exact payload.
            </p>
          </div>
          <div className="info-card">
            <h3>Reliable submission</h3>
            <ul>
              <li>Nonce and expiry bound confirmation</li>
              <li>Payload hash detects edited drafts</li>
              <li>Idempotency prevents duplicate tickets</li>
              <li>Ambiguous connector outcomes stay pending</li>
            </ul>
          </div>
        </aside>
      </section>
    </>
  );
}
