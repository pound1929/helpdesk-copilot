export function PageHeader({
  eyebrow,
  title,
  description,
  badge,
}: {
  eyebrow: string;
  title: string;
  description: string;
  badge?: string;
}) {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <div className="title-row">
          <h1>{title}</h1>
          {badge ? <span className="soft-badge">{badge}</span> : null}
        </div>
        <p>{description}</p>
      </div>
      <div className="header-meta">
        <span className="status-dot" />
        Policy checks active
      </div>
    </header>
  );
}
