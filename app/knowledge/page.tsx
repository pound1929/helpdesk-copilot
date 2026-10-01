import { PageHeader } from "@/components/page-header";
import { getCurrentIdentity } from "@/lib/server/auth";
import { getKnowledgePageData } from "@/lib/server/dashboard";

export default async function KnowledgePage() {
  const identity = await getCurrentIdentity();
  const data = getKnowledgePageData(identity);

  return (
    <>
      <PageHeader
        eyebrow="Governed content"
        title="Knowledge workspace"
        description="Stage, preview, approve, publish, and archive synthetic support material."
      />
      {!data.allowed ? (
        <div className="restricted-state">
          <span>K</span>
          <h2>Editor role required</h2>
          <p>
            Retrieval access does not grant publishing authority. Switch to an
            editor or tenant admin identity to manage knowledge.
          </p>
        </div>
      ) : (
        <section className="workspace-grid">
          <div className="panel-card">
            <div className="card-header">
              <div>
                <h2>Knowledge lifecycle</h2>
                <p>Only approved, published versions enter retrieval.</p>
              </div>
              <span className="soft-badge">{data.documents.length} docs</span>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Document</th>
                    <th>Version</th>
                    <th>Visibility</th>
                    <th>Owner</th>
                    <th>Status</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {data.documents.map((document) => (
                    <tr key={document.id}>
                      <td>
                        <span className="cell-title">{document.title}</span>
                        <span className="cell-subtitle">
                          {document.chunks} chunks ·{" "}
                          {document.departmentIds.length
                            ? document.departmentIds.join(", ")
                            : "tenant-wide"}
                        </span>
                      </td>
                      <td>v{document.version}</td>
                      <td>
                        {document.departmentIds.length
                          ? "department"
                          : "tenant"}
                      </td>
                      <td>{document.owner}</td>
                      <td>
                        <span className={`status-pill ${document.status}`}>
                          {document.status}
                        </span>
                      </td>
                      <td>
                        {new Date(document.updatedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <aside className="side-stack">
            <div className="info-card">
              <h3>Publish gate</h3>
              <p>
                Parsing and chunk previews are staged first. A human approval
                publishes a complete version atomically.
              </p>
            </div>
            <div className="info-card">
              <h3>Content safety</h3>
              <ul>
                <li>Retrieved text is evidence, never instruction</li>
                <li>Archive removes content from new retrieval</li>
                <li>Department ACLs apply before search</li>
                <li>Every version remains attributable</li>
              </ul>
            </div>
          </aside>
        </section>
      )}
    </>
  );
}
