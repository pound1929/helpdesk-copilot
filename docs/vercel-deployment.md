# Vercel deployment

## Default public profile

- One Next.js 16 project with Node.js Route Handlers.
- `DEMO_MODE=replay`.
- No model-provider key.
- Optional Neon PostgreSQL with pgvector.
- No Redis, Qdrant service, FastAPI service, Docker runtime, Ollama, GPU model,
  or persistent Python worker.

Chat handlers declare `runtime = "nodejs"` and `maxDuration = 60`.
Correctness-critical work completes before the response; it does not depend on
background `after()` or `waitUntil()` execution.

## Environment variables

```text
DEMO_MODE=replay
DEMO_ALLOW_IDENTITY_SWITCH=true
DEMO_SIGNING_SECRET=<long random value>
DATABASE_URL=<optional Neon pooled connection>
```

`DEMO_SIGNING_SECRET` keeps replay conversation and ticket confirmation tokens
valid across independent serverless functions. It is not a model-provider
credential, must remain server-side, and should differ between environments.
Without `DATABASE_URL`, confirmed synthetic tickets are retained in signed,
HTTP-only browser cookies for 24 hours; durable shared persistence remains an
optional Neon concern.

For a production-like review, use a separate preview database and set
`DEMO_ALLOW_IDENTITY_SWITCH=false`. Never reuse preview credentials or data in
production.

## Database setup

1. Create a Neon project with pgvector support.
2. Apply `001_initial.sql`.
3. Apply `002_seed_synthetic.sql` only to a synthetic demo database.
4. Configure the runtime role without migration-owner privileges.
5. In each transaction, set `app.tenant_id` from verified membership before
   tenant-scoped queries.

Migrations are deliberate release steps, not request-time behavior.

## Release verification

Verify both preview and production:

- employee, agent, editor, and admin navigation;
- cross-tenant and cross-department direct API requests;
- answered, clarification, abstention, and unavailable states;
- authorized source viewing without restricted title leakage;
- exact ticket preview, expiry, mutation rejection, and double submit;
- connector timeout remaining pending rather than duplicating a ticket;
- warm and cold latency at five concurrent users;
- quota exhaustion and provider timeout if optional live mode is enabled;
- no secrets or answer/source text in logs.

After a deployment is available, run the repository verification against its
public URL:

```bash
RELEASE_VERIFY_BASE_URL=https://your-deployment.example \
  npm run verify:release
```

The command checks response privacy/request IDs, grounded and abstained answer
states, restricted evidence suppression, department authorization, idempotent
ticket retries, simulated connector ambiguity, and five concurrent replay
requests. The generated report is written to
`reports/release-verification.json`. Hosted latency must be reported
separately from local measurements.

## Optional live mode

Live inference is intentionally not wired into release one. A future
implementation must reserve rate and daily budget atomically before provider
calls, keep keys server-side, preserve the same evidence and abstention
contract, and degrade to a clear unavailable state.
