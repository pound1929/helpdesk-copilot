import type { Identity, KnowledgeSource, Ticket } from "@/lib/domain";

export function hasRole(identity: Identity, role: Identity["roles"][number]) {
  return identity.roles.includes(role);
}

export function canAccessSource(identity: Identity, source: KnowledgeSource) {
  if (identity.tenantId !== source.tenantId || source.status !== "published") {
    return false;
  }

  if (hasRole(identity, "admin")) {
    return true;
  }

  return (
    source.visibility === "tenant" ||
    source.departmentIds.some((departmentId) =>
      identity.departmentIds.includes(departmentId),
    )
  );
}

export function canReadTicket(identity: Identity, ticket: Ticket) {
  if (identity.tenantId !== ticket.tenantId) {
    return false;
  }

  if (ticket.requesterId === identity.id || hasRole(identity, "admin")) {
    return true;
  }

  if (!hasRole(identity, "agent")) {
    return false;
  }

  return ticket.departmentIds.some((departmentId) =>
    identity.departmentIds.includes(departmentId),
  );
}

export function canWorkTickets(identity: Identity) {
  return hasRole(identity, "agent") || hasRole(identity, "admin");
}

export function canEditKnowledge(identity: Identity) {
  return hasRole(identity, "editor") || hasRole(identity, "admin");
}

export function canViewOperations(identity: Identity) {
  return hasRole(identity, "admin");
}
