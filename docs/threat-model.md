# Threat model

## Protected assets

- Tenant and department-restricted source text and titles.
- Membership, role, and department grants.
- User questions, answer traces, and ticket histories.
- Ticket confirmation authority and connector delivery state.
- Evaluation failure cases and operational audit records.

## Primary threats and controls

| Threat | Control |
| --- | --- |
| Browser forges tenant, role, or group | Resolve a known identity ID and load grants server-side |
| Cross-tenant object lookup | Tenant match in every resource policy; RLS as defense in depth |
| Agent reads unrelated department queue | Agent role plus department overlap is required |
| Restricted title leaks through citations | Filter before retrieval and re-check before display |
| Prompt injection in a document | Treat chunks only as evidence; never execute retrieved instructions |
| Unsupported question receives plausible answer | Explicit abstention and human handoff |
| Ticket is created without consent | Exact preview plus nonce, expiry, actor, tenant, and payload hash |
| Double click creates two tickets | Per-tenant, per-action idempotency key |
| Connector times out after accepting request | Durable outbox and verification state; no blind retry |
| Feedback publishes unsafe knowledge | Feedback enters review queue only |
| Logs expose prompts or source text | Store redacted metadata and request/trace IDs |
| Demo identity switching reaches production | Disable switching when `DEMO_MODE=live` |

## Security invariants

1. ACL errors fail closed.
2. Tenant admin authority never crosses tenant boundaries.
3. Agent status alone never grants all-department document access.
4. Unauthorized text must not enter retrieval context, answers, source views,
   history, tickets, evaluation traces, or logs.
5. A confirmed ticket action is persisted exactly once.
6. No external action is inferred from natural-language content alone.

## Test strategy

The unit suite covers cross-tenant and cross-department policy decisions,
restricted replay evidence, draft expiry and mutation, and idempotency scope.
The synthetic benchmark includes 40 access-control and 20 workflow/failure
cases. Deployed verification should additionally probe direct object URLs,
concurrent confirmation, preview/production separation, timeout semantics, and
cold/warm latency.
