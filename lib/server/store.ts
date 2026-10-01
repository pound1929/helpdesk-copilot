import "server-only";

import { createHash, randomUUID } from "node:crypto";

import type {
  AuditEvent,
  Conversation,
  Ticket,
  TicketDraft,
} from "@/lib/domain";
import { initialTickets } from "@/lib/server/seed";

type Feedback = {
  id: string;
  answerId: string;
  actorId: string;
  reason: string;
  helpful: boolean;
  createdAt: string;
};

type DemoStore = {
  conversations: Conversation[];
  ticketDrafts: TicketDraft[];
  tickets: Ticket[];
  auditEvents: AuditEvent[];
  feedback: Feedback[];
  idempotency: Map<string, string>;
};

declare global {
  var helpdeskDemoStore: DemoStore | undefined;
}

function createStore(): DemoStore {
  return {
    conversations: [],
    ticketDrafts: [],
    tickets: structuredClone(initialTickets),
    auditEvents: [],
    feedback: [],
    idempotency: new Map(),
  };
}

export const store = globalThis.helpdeskDemoStore ?? createStore();
globalThis.helpdeskDemoStore = store;

export function makeId(prefix: string) {
  return `${prefix}-${randomUUID()}`;
}

export function payloadHash(payload: object) {
  return createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");
}

export function appendAudit(
  event: Omit<AuditEvent, "id" | "createdAt">,
) {
  store.auditEvents.unshift({
    ...event,
    id: makeId("audit"),
    createdAt: new Date().toISOString(),
  });
}
