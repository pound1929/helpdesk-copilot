import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  canAccessSource,
  canReadTicket,
  canViewOperations,
} from "@/lib/core/policy";
import { identities, initialTickets, sources } from "@/lib/fixtures/demo-data";

function identity(id: string) {
  return identities.find((candidate) => candidate.id === id)!;
}

function source(id: string) {
  return sources.find((candidate) => candidate.id === id)!;
}

describe("authorization policy", () => {
  test("allows tenant-wide published evidence", () => {
    assert.equal(
      canAccessSource(identity("id-mei"), source("src-vpn-ns")),
      true,
    );
  });

  test("denies a source outside the actor department", () => {
    assert.equal(
      canAccessSource(identity("id-mei"), source("src-erp-finance")),
      false,
    );
    assert.equal(
      canAccessSource(identity("id-alex"), source("src-erp-finance")),
      true,
    );
  });

  test("denies cross-tenant evidence", () => {
    assert.equal(
      canAccessSource(identity("id-mei"), source("src-printer-harbor")),
      false,
    );
  });

  test("scopes agent queues by department", () => {
    const financeTicket = initialTickets.find(
      (ticket) => ticket.displayId === "HD-1042",
    )!;
    const engineeringTicket = initialTickets.find(
      (ticket) => ticket.displayId === "HD-1038",
    )!;
    assert.equal(canReadTicket(identity("id-lina"), financeTicket), false);
    assert.equal(canReadTicket(identity("id-lina"), engineeringTicket), true);
  });

  test("limits operations to tenant admins", () => {
    assert.equal(canViewOperations(identity("id-lina")), false);
    assert.equal(canViewOperations(identity("id-noah")), true);
  });
});
