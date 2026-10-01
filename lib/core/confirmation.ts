import type { TicketDraft } from "@/lib/domain";

export function confirmationPayload(draft: TicketDraft) {
  return {
    tenantId: draft.tenantId,
    actorId: draft.actorId,
    summary: draft.summary,
    category: draft.category,
    priority: draft.priority,
    destination: draft.destination,
    nonce: draft.nonce,
  };
}

export function confirmationIsCurrent(
  draft: TicketDraft,
  input: { nonce: string; now: number; expectedHash: string },
) {
  return (
    draft.status === "awaiting_confirmation" &&
    draft.nonce === input.nonce &&
    new Date(draft.expiresAt).getTime() > input.now &&
    draft.payloadHash === input.expectedHash
  );
}

export function ticketIdempotencyKey(tenantId: string, key: string) {
  return `${tenantId}:ticket-confirm:${key}`;
}
