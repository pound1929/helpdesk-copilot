# Claim ledger

This ledger separates implemented behavior, synthetic demonstration data, and
future work. It prevents portfolio copy from implying unverified workplace or
production outcomes.

| Claim | Classification | Evidence |
| --- | --- | --- |
| English and Traditional Chinese scenarios are supported | Implemented | Replay fixtures and Ask workspace |
| Policy runs before evidence is displayed | Implemented | Policy module, replay service, source route |
| Confirmation uses actor, tenant, nonce, expiry, and payload hash | Implemented | Confirmation core and ticket service |
| Confirming the same action is idempotent | Implemented in demo and schema | In-memory map; PostgreSQL key table |
| External connector delivery is production-ready | Not claimed | Behavior is explicitly labeled simulated |
| Candidate D achieved 92.5% Recall@5 | Synthetic recorded demonstration | 75/80 in the seeded evaluation run |
| Displayed isolation checks have zero failures | Synthetic recorded demonstration | 40/40 seeded checks |
| The system meets the 10-second p95 release target | Not measured in production | Synthetic replay latency only |
| This system was delivered at Makalot | Explicitly false | Standalone portfolio recreation |
| Real Entra ID or privileged actions are supported | Deferred | Architecture scope |

## Proposed release gates

These are targets, not historical results:

- Evidence Recall@5 ≥ 90% on holdout answerable cases.
- Answer correctness ≥ 85%.
- Citation support ≥ 95%.
- Unsupported-answer handling ≥ 90%.
- Zero observed isolation failures.
- Exactly one verified ticket per confirmed action.
- No ticket without explicit confirmation.
- Initial p95 end-to-end latency ≤ 10 seconds at five concurrent users.
