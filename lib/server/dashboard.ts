import "server-only";

import type { Identity } from "@/lib/domain";
import {
  canEditKnowledge,
  canViewOperations,
  canWorkTickets,
} from "@/lib/server/policy";
import {
  documents,
  evaluationRuns,
  identities,
  sources,
} from "@/lib/server/seed";
import { store } from "@/lib/server/store";
import {
  currentTicketReceipts,
  visibleTickets,
} from "@/lib/server/tickets";

export function getShellData(identity: Identity) {
  return {
    identity: {
      id: identity.id,
      name: identity.name,
      nameZh: identity.nameZh,
      tenantName: identity.tenantName,
      roles: identity.roles,
      accent: identity.accent,
    },
    identities: identities.map(
      ({ id, name, nameZh, tenantName, roles, accent }) => ({
        id,
        name,
        nameZh,
        tenantName,
        roles,
        accent,
      }),
    ),
    capabilities: {
      agent: canWorkTickets(identity),
      knowledge: canEditKnowledge(identity),
      operations: canViewOperations(identity),
    },
  };
}

export async function getTicketsPageData(identity: Identity) {
  return visibleTickets(identity, await currentTicketReceipts());
}

export async function getAgentPageData(identity: Identity) {
  if (!canWorkTickets(identity)) {
    return { allowed: false as const, tickets: [] };
  }
  return {
    allowed: true as const,
    tickets: visibleTickets(identity, await currentTicketReceipts()),
  };
}

export function getKnowledgePageData(identity: Identity) {
  return {
    allowed: canEditKnowledge(identity),
    documents: documents.filter(
      (document) => document.tenantId === identity.tenantId,
    ),
  };
}

export function getEvaluationPageData(identity: Identity) {
  return {
    allowed:
      identity.roles.includes("admin") || identity.roles.includes("editor"),
    runs: evaluationRuns,
  };
}

export async function getOperationsData(identity: Identity) {
  const tenantTickets = visibleTickets(
    identity,
    await currentTicketReceipts(),
  ).filter(
    (ticket) => ticket.tenantId === identity.tenantId,
  );
  return {
    allowed: canViewOperations(identity),
    metrics: {
      p50LatencyMs: 612,
      p95LatencyMs: 2310,
      answered: 73,
      abstained: 18,
      clarification: 9,
      errorRate: 0.8,
      pendingActions: tenantTickets.filter(
        (ticket) => ticket.connectorState === "simulated_pending",
      ).length,
      publishedSources: sources.filter(
        (source) =>
          source.tenantId === identity.tenantId &&
          source.status === "published",
      ).length,
    },
    auditEvents: store.auditEvents
      .filter((event) => event.tenantId === identity.tenantId)
      .slice(0, 8),
  };
}
