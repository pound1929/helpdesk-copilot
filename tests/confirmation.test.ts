import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "node:test";

import {
  confirmationIsCurrent,
  confirmationPayload,
  ticketIdempotencyKey,
} from "@/lib/core/confirmation";
import type { TicketDraft } from "@/lib/domain";

function hash(payload: object) {
  return createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");
}

function draft(overrides: Partial<TicketDraft> = {}): TicketDraft {
  const base: TicketDraft = {
    id: "draft-test",
    tenantId: "tenant-northstar",
    actorId: "id-mei",
    question: "Unsupported request",
    summary: "Unsupported request",
    category: "General support",
    priority: "normal",
    destination: "Northstar Service Desk",
    nonce: "28e254c8-f384-433f-b3a6-60f369491879",
    payloadHash: "",
    expiresAt: "2030-01-01T00:15:00.000Z",
    status: "awaiting_confirmation",
    confirmationToken: "test-confirmation-token",
    ...overrides,
  };
  return {
    ...base,
    payloadHash: overrides.payloadHash ?? hash(confirmationPayload(base)),
  };
}

describe("ticket confirmation", () => {
  test("accepts the exact unexpired draft", () => {
    const value = draft();
    assert.equal(
      confirmationIsCurrent(value, {
        nonce: value.nonce,
        now: new Date("2030-01-01T00:00:00.000Z").getTime(),
        expectedHash: hash(confirmationPayload(value)),
      }),
      true,
    );
  });

  test("rejects an expired or nonce-mismatched draft", () => {
    const value = draft();
    assert.equal(
      confirmationIsCurrent(value, {
        nonce: value.nonce,
        now: new Date("2030-01-01T00:16:00.000Z").getTime(),
        expectedHash: hash(confirmationPayload(value)),
      }),
      false,
    );
    assert.equal(
      confirmationIsCurrent(value, {
        nonce: "4cdacdd1-068d-4a58-9164-93547ec0b835",
        now: new Date("2030-01-01T00:00:00.000Z").getTime(),
        expectedHash: hash(confirmationPayload(value)),
      }),
      false,
    );
  });

  test("rejects a draft changed after preview", () => {
    const value = draft();
    const changed = { ...value, priority: "urgent" as const };
    assert.equal(
      confirmationIsCurrent(changed, {
        nonce: changed.nonce,
        now: new Date("2030-01-01T00:00:00.000Z").getTime(),
        expectedHash: hash(confirmationPayload(changed)),
      }),
      false,
    );
  });

  test("scopes idempotency keys by tenant and action", () => {
    assert.equal(
      ticketIdempotencyKey("tenant-northstar", "click-1"),
      "tenant-northstar:ticket-confirm:click-1",
    );
    assert.notEqual(
      ticketIdempotencyKey("tenant-northstar", "click-1"),
      ticketIdempotencyKey("tenant-harbor", "click-1"),
    );
  });
});
