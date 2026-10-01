import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";

import {
  confirmationIsCurrent,
  confirmationPayload,
  ticketIdempotencyKey,
} from "@/lib/core/confirmation";
import {
  openReplayToken,
  sealReplayToken,
} from "@/lib/core/replay-tokens";
import type {
  Identity,
  Ticket,
  TicketDraft,
  TicketPriority,
} from "@/lib/domain";
import { ApiError } from "@/lib/server/http";
import { canReadTicket } from "@/lib/server/policy";
import { initialTickets } from "@/lib/server/seed";
import {
  appendAudit,
  payloadHash,
} from "@/lib/server/store";

const ticketCookiePrefix = "helpdesk_ticket_";
const ticketLifetimeSeconds = 24 * 60 * 60;

const ticketSchema = z.object({
  id: z.string().min(1),
  displayId: z.string().min(1),
  tenantId: z.string().min(1),
  requesterId: z.string().min(1),
  requesterName: z.string().min(1),
  departmentIds: z.array(z.string()),
  summary: z.string().min(1),
  category: z.string().min(1),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  status: z.enum([
    "draft",
    "awaiting_confirmation",
    "queued",
    "submitted",
    "assigned",
    "in_progress",
    "resolved",
    "closed",
  ]),
  assignedTo: z.string().optional(),
  escalationReason: z.string(),
  attemptedSteps: z.array(z.string()),
  sourceIds: z.array(z.string()),
  connectorState: z.enum([
    "not_requested",
    "simulated_pending",
    "simulated_verified",
  ]),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  replies: z.array(
    z.object({
      id: z.string(),
      author: z.string(),
      role: z.enum(["requester", "agent"]),
      body: z.string(),
      createdAt: z.string().datetime(),
    }),
  ),
});

const draftTokenSchema = z.object({
  kind: z.literal("ticket-draft"),
  draft: z.object({
    id: z.string().min(1),
    tenantId: z.string().min(1),
    actorId: z.string().min(1),
    question: z.string().min(1),
    summary: z.string().min(1),
    category: z.string().min(1),
    priority: z.enum(["low", "normal", "high", "urgent"]),
    destination: z.string().min(1),
    nonce: z.string().uuid(),
    payloadHash: z.string().length(64),
    expiresAt: z.string().datetime(),
    status: z.literal("awaiting_confirmation"),
  }),
});

const ticketReceiptSchema = z.object({
  kind: z.literal("ticket-receipt"),
  ticket: ticketSchema,
  idempotencyKey: z.string().min(8),
  payloadHash: z.string().length(64),
});

type TicketReceipt = z.infer<typeof ticketReceiptSchema>;

function ticketIdentity(tenantId: string, idempotencyKey: string) {
  return createHash("sha256")
    .update(ticketIdempotencyKey(tenantId, idempotencyKey))
    .digest("hex");
}

function ticketCookieName(ticketId: string) {
  return `${ticketCookiePrefix}${ticketId.replaceAll(/[^a-zA-Z0-9]/g, "")}`;
}

function parseTicketReceipts(values: string[]) {
  return values.flatMap((value) => {
    const result = ticketReceiptSchema.safeParse(openReplayToken(value));
    return result.success ? [result.data] : [];
  });
}

export function ticketReceiptsFromCookieHeader(cookieHeader: string | null) {
  if (!cookieHeader) {
    return [];
  }

  const values = cookieHeader
    .split(";")
    .map((cookie) => cookie.trim().split("=", 2))
    .filter(([name, value]) => name.startsWith(ticketCookiePrefix) && value)
    .map(([, value]) => value);
  return parseTicketReceipts(values);
}

export async function currentTicketReceipts() {
  const cookieStore = await cookies();
  return parseTicketReceipts(
    cookieStore
      .getAll()
      .filter(({ name }) => name.startsWith(ticketCookiePrefix))
      .map(({ value }) => value),
  );
}

export function serializeTicketReceipt(
  receipt: TicketReceipt,
  secure: boolean,
) {
  const token = sealReplayToken(receipt);
  return [
    `${ticketCookieName(receipt.ticket.id)}=${token}`,
    "Path=/",
    `Max-Age=${ticketLifetimeSeconds}`,
    "HttpOnly",
    "SameSite=Lax",
    secure ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export function createTicketDraft(input: {
  tenantId: string;
  actorId: string;
  question: string;
  summary: string;
  category: string;
  priority: TicketPriority;
}) {
  const nonce = randomUUID();
  const draftWithoutToken = {
    id: `draft-${randomUUID()}`,
    ...input,
    destination: "Northstar Service Desk",
    nonce,
    payloadHash: payloadHash({
      tenantId: input.tenantId,
      actorId: input.actorId,
      summary: input.summary,
      category: input.category,
      priority: input.priority,
      destination: "Northstar Service Desk",
      nonce,
    }),
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    status: "awaiting_confirmation" as const,
  };
  const confirmationToken = sealReplayToken({
    kind: "ticket-draft",
    draft: draftWithoutToken,
  });

  return { ...draftWithoutToken, confirmationToken };
}

export function confirmDraft(input: {
  identity: Identity;
  draftId: string;
  nonce: string;
  idempotencyKey: string;
  simulator: "success" | "timeout";
  confirmationToken: string;
  receipts: TicketReceipt[];
}) {
  const draftResult = draftTokenSchema.safeParse(
    openReplayToken(input.confirmationToken),
  );
  if (!draftResult.success || draftResult.data.draft.id !== input.draftId) {
    throw new ApiError(404, "DRAFT_NOT_FOUND", "Ticket draft not found.");
  }
  const draft: TicketDraft = {
    ...draftResult.data.draft,
    confirmationToken: input.confirmationToken,
  };
  if (
    draft.tenantId !== input.identity.tenantId ||
    draft.actorId !== input.identity.id
  ) {
    throw new ApiError(403, "DRAFT_FORBIDDEN", "This draft is not available.");
  }

  const key = ticketIdempotencyKey(draft.tenantId, input.idempotencyKey);
  const existingReceipt = input.receipts.find(
    (receipt) =>
      ticketIdempotencyKey(
        receipt.ticket.tenantId,
        receipt.idempotencyKey,
      ) === key,
  );
  if (existingReceipt) {
    if (existingReceipt.payloadHash !== draft.payloadHash) {
      throw new ApiError(
        409,
        "IDEMPOTENCY_CONFLICT",
        "This idempotency key was already used for another payload.",
      );
    }
    return existingReceipt;
  }

  if (new Date(draft.expiresAt).getTime() <= Date.now()) {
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

  const ticketHash = ticketIdentity(draft.tenantId, input.idempotencyKey);
  const now = new Date(
    new Date(draft.expiresAt).getTime() - 15 * 60 * 1000,
  ).toISOString();
  const ticket: Ticket = {
    id: `ticket-${ticketHash.slice(0, 24)}`,
    displayId: `HD-${100000 + (Number.parseInt(ticketHash.slice(0, 6), 16) % 900000)}`,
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
  return {
    kind: "ticket-receipt" as const,
    ticket,
    idempotencyKey: input.idempotencyKey,
    payloadHash: draft.payloadHash,
  };
}

export function visibleTickets(
  identity: Identity,
  receipts: TicketReceipt[] = [],
) {
  const tickets = new Map(
    [...initialTickets, ...receipts.map(({ ticket }) => ticket)].map(
      (ticket) => [ticket.id, ticket],
    ),
  );
  return [...tickets.values()].filter((ticket) =>
    canReadTicket(identity, ticket),
  );
}

export function getVisibleTicket(
  identity: Identity,
  ticketId: string,
  receipts: TicketReceipt[] = [],
) {
  const ticket = visibleTickets(identity, receipts).find(
    (candidate) => candidate.id === ticketId,
  );
  if (!ticket || !canReadTicket(identity, ticket)) {
    throw new ApiError(404, "TICKET_NOT_FOUND", "Ticket not found.");
  }
  return ticket;
}
