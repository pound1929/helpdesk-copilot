import "server-only";

import { randomUUID } from "node:crypto";

import {
  confirmationIsCurrent,
  confirmationPayload,
  ticketIdempotencyKey,
} from "@/lib/core/confirmation";
import type { Identity, Ticket } from "@/lib/domain";
import { ApiError } from "@/lib/server/http";
import { canReadTicket } from "@/lib/server/policy";
import {
  appendAudit,
  makeId,
  payloadHash,
  store,
} from "@/lib/server/store";

export function confirmDraft(input: {
  identity: Identity;
  draftId: string;
  nonce: string;
  idempotencyKey: string;
  simulator: "success" | "timeout";
}) {
  const draft = store.ticketDrafts.find(
    (candidate) => candidate.id === input.draftId,
  );
  if (!draft) {
    throw new ApiError(404, "DRAFT_NOT_FOUND", "Ticket draft not found.");
  }
  if (
    draft.tenantId !== input.identity.tenantId ||
    draft.actorId !== input.identity.id
  ) {
    throw new ApiError(403, "DRAFT_FORBIDDEN", "This draft is not available.");
  }

  const key = ticketIdempotencyKey(draft.tenantId, input.idempotencyKey);
  const existingTicketId = store.idempotency.get(key);
  if (existingTicketId) {
    return store.tickets.find((ticket) => ticket.id === existingTicketId)!;
  }

  if (new Date(draft.expiresAt).getTime() <= Date.now()) {
    draft.status = "expired";
    throw new ApiError(409, "DRAFT_EXPIRED", "This confirmation has expired.");
  }
  if (!confirmationIsCurrent(draft, {
    nonce: input.nonce,
    now: Date.now(),
    expectedHash: payloadHash(confirmationPayload(draft)),
  })) {
    throw new ApiError(
      409,
      "CONFIRMATION_MISMATCH",
      "The confirmed payload no longer matches the draft.",
    );
  }

  const now = new Date().toISOString();
  const ticket: Ticket = {
    id: makeId("ticket"),
    displayId: `HD-${1043 + store.tickets.length}`,
    tenantId: draft.tenantId,
    requesterId: input.identity.id,
    requesterName: input.identity.name,
    departmentIds: input.identity.departmentIds,
    summary: draft.summary,
    category: draft.category,
    priority: draft.priority,
    status: input.simulator === "timeout" ? "queued" : "submitted",
    escalationReason: "Copilot did not have sufficient authorized evidence.",
    attemptedSteps: ["Asked Helpdesk Copilot", "Reviewed available evidence"],
    sourceIds: [],
    connectorState:
      input.simulator === "timeout"
        ? "simulated_pending"
        : "simulated_verified",
    createdAt: now,
    updatedAt: now,
    replies: [],
  };
  store.tickets.unshift(ticket);
  store.idempotency.set(key, ticket.id);
  draft.status = "confirmed";
  appendAudit({
    tenantId: ticket.tenantId,
    actorId: input.identity.id,
    action: "ticket.confirmed",
    resourceType: "ticket",
    resourceId: ticket.id,
    traceId: randomUUID(),
    detail:
      input.simulator === "timeout"
        ? "In-app ticket created; external connector simulator is pending verification."
        : "In-app ticket created exactly once.",
  });
  return ticket;
}

export function visibleTickets(identity: Identity) {
  return store.tickets.filter((ticket) => canReadTicket(identity, ticket));
}

export function getVisibleTicket(identity: Identity, ticketId: string) {
  const ticket = store.tickets.find((candidate) => candidate.id === ticketId);
  if (!ticket || !canReadTicket(identity, ticket)) {
    throw new ApiError(404, "TICKET_NOT_FOUND", "Ticket not found.");
  }
  return ticket;
}
