# Helpdesk Copilot

A permission-aware enterprise support demo built with synthetic companies,
identities, policies, documents, and tickets. The public experience defaults to
deterministic replay mode, so it demonstrates grounded answers, access control,
explicit abstention, and reliable human handoff without model-provider keys.

> This is a portfolio recreation. It does not represent a system delivered at
> Makalot or any other employer, and it contains no employer or production data.

## What it demonstrates

- Server-resolved tenant, role, and department membership.
- Authorization before retrieval and again before source display.
- Evidence-linked English and Traditional Chinese support answers.
- Explicit answer, clarification, abstention, unavailable, draft, and submitted
  states—without fabricated confidence percentages.
- Ticket previews bound to actor, tenant, payload hash, nonce, and expiry.
- Idempotent confirmation and a labeled external connector simulator.
- Department-scoped agent queues and governed knowledge publishing.
- A 200-case synthetic benchmark with a frozen 80-case holdout.
- Redacted operational metrics and tenant-scoped audit events.

## Local development

Requirements: Node.js 22+, npm 10+, and Python 3.11+ for offline tools.

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`. Use the identity selector in the sidebar to
exercise employee, agent, editor, admin, cross-department, and cross-tenant
policies.

Replay mode does not require a database or provider credential. Process-local
state intentionally resets when the server restarts.

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build

python3 scripts/generate_evaluation.py
python3 scripts/evaluate_replay.py
python3 scripts/ingest_knowledge.py
```

`npm run check` runs lint, typecheck, unit tests, and the production build.
`npm run check:release` adds API-level verification for evidence isolation,
abstention, idempotent ticket retries, ambiguous connector outcomes, response
headers, and five-user concurrent replay.

To run the same release checks against a deployed replay environment:

```bash
RELEASE_VERIFY_BASE_URL=https://your-deployment.example \
  npm run verify:release
```

Serverless replay deployments also require a long random
`DEMO_SIGNING_SECRET` so synthetic workflow receipts can be verified across
independent Route Handler functions. No model-provider key is required.

## PostgreSQL / Neon profile

The release-oriented schema in `db/migrations` uses PostgreSQL, pgvector,
generated full-text search vectors, HNSW indexing, tenant columns,
transactional idempotency records, and an outbox for ambiguous delivery.

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
  -f db/migrations/001_initial.sql \
  -f db/migrations/002_seed_synthetic.sql
```

Set `app.tenant_id` inside each database transaction before tenant-scoped
queries. Application authorization remains required; row-level security is
defense in depth.

## Project map

```text
app/                     Next.js pages and Route Handlers
components/              Interactive shell and Copilot workspace
lib/core/                Pure replay and confirmation invariants
lib/server/              Identity, policy, seed, store, and services
db/migrations/           PostgreSQL + pgvector schema and synthetic seed
fixtures/                Synthetic knowledge and evaluation cases
scripts/                 Offline ingestion and evaluation utilities
reports/                 Reproducible local release verification output
tests/                   Authorization, replay, and workflow tests
docs/                    Architecture, threat model, claims, deployment
```

See `docs/vercel-deployment.md` for the deployment profile. Live inference and
real identity/connectors are intentionally deferred.

## License

MIT. Synthetic names, companies, policies, and issue codes are fictional.
