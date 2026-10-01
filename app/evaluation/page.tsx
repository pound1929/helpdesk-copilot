import { PageHeader } from "@/components/page-header";
import { getCurrentIdentity } from "@/lib/server/auth";
import { getEvaluationPageData } from "@/lib/server/dashboard";

export default async function EvaluationPage() {
  const identity = await getCurrentIdentity();
  const data = getEvaluationPageData(identity);
  const selectedRun = data.runs.find((run) => run.status === "selected");
  const selectedRecall = selectedRun
    ? (selectedRun.metrics.recallAt5[0] / selectedRun.metrics.recallAt5[1]) *
      100
    : 0;
  const selectedCitationSupport = selectedRun
    ? (selectedRun.metrics.citationSupport[0] /
        selectedRun.metrics.citationSupport[1]) *
      100
    : 0;

  return (
    <>
      <PageHeader
        eyebrow="Reproducible quality"
        title="Evaluation lab"
        description="Compare retrieval and abstention configurations against a frozen synthetic holdout."
        badge="80 holdout cases"
      />
      {!data.allowed ? (
        <div className="restricted-state">
          <span>E</span>
          <h2>Reviewer role required</h2>
          <p>
            Benchmark details and failure cases are limited to synthetic
            editors and admins. Switch identities to explore the evaluation
            workspace.
          </p>
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <span>Benchmark cases</span>
              <strong>200</strong>
              <small>120 development · 80 frozen</small>
            </div>
            <div className="stat-card">
              <span>Answerable</span>
              <strong>80</strong>
              <small>Evidence-backed issue families</small>
            </div>
            <div className="stat-card">
              <span>Access control</span>
              <strong>40</strong>
              <small>Cross-tenant and department cases</small>
            </div>
            <div className="stat-card">
              <span>Workflow / failure</span>
              <strong>20</strong>
              <small>Timeout, replay, and idempotency</small>
            </div>
          </div>
          <section className="workspace-grid">
            <div className="panel-card">
              <div className="card-header">
                <div>
                  <h2>Recorded evaluation runs</h2>
                  <p>
                    Targets are labeled as targets; results include
                    denominators.
                  </p>
                </div>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Run</th>
                      <th>Configuration</th>
                      <th>Recall@5</th>
                      <th>Correctness</th>
                      <th>Citation support</th>
                      <th>Isolation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.runs.map((run) => (
                      <tr key={run.id}>
                        <td>
                          <span className="cell-title">{run.name}</span>
                          <span className="cell-subtitle">
                            {run.datasetHash} · {run.createdAt.slice(0, 10)}
                          </span>
                        </td>
                        <td>{run.configuration}</td>
                        <td>
                          {(
                            (run.metrics.recallAt5[0] /
                              run.metrics.recallAt5[1]) *
                            100
                          ).toFixed(1)}
                          % ({run.metrics.recallAt5.join("/")})
                        </td>
                        <td>
                          {(
                            (run.metrics.correctness[0] /
                              run.metrics.correctness[1]) *
                            100
                          ).toFixed(1)}
                          % ({run.metrics.correctness.join("/")})
                        </td>
                        <td>
                          {(
                            (run.metrics.citationSupport[0] /
                              run.metrics.citationSupport[1]) *
                            100
                          ).toFixed(1)}
                          % ({run.metrics.citationSupport.join("/")})
                        </td>
                        <td>
                          {run.metrics.isolation[1] -
                            run.metrics.isolation[0]}{" "}
                          failures ({run.metrics.isolation.join("/")})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <aside className="side-stack">
              <div className="info-card">
                <h3>{selectedRun?.name ?? "Selected run"}</h3>
                <div className="metric-bar">
                  <div className="metric-label">
                    <span>Evidence Recall@5</span>
                    <strong>{selectedRecall.toFixed(1)}%</strong>
                  </div>
                  <div className="metric-track">
                    <div
                      className="metric-fill"
                      style={{ width: `${selectedRecall}%` }}
                    />
                  </div>
                </div>
                <div className="metric-bar">
                  <div className="metric-label">
                    <span>Citation support</span>
                    <strong>{selectedCitationSupport.toFixed(1)}%</strong>
                  </div>
                  <div className="metric-track">
                    <div
                      className="metric-fill orange"
                      style={{ width: `${selectedCitationSupport}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="info-card">
                <h3>Holdout composition</h3>
                <ul>
                  <li>Answerable: 32 cases</li>
                  <li>Ambiguous: 12 cases</li>
                  <li>Unsupported: 12 cases</li>
                  <li>Access control: 16 cases</li>
                  <li>Workflow / failure: 8 cases</li>
                </ul>
              </div>
            </aside>
          </section>
        </>
      )}
    </>
  );
}
