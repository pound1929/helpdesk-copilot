import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  openReplayToken,
  sealReplayToken,
} from "@/lib/core/replay-tokens";

process.env.DEMO_SIGNING_SECRET = "test-only-replay-signing-secret";

describe("replay workflow tokens", () => {
  test("round-trips a signed payload", () => {
    const payload = {
      kind: "conversation",
      tenantId: "tenant-northstar",
      actorId: "id-mei",
    };

    assert.deepEqual(openReplayToken(sealReplayToken(payload)), payload);
  });

  test("rejects a modified payload", () => {
    const token = sealReplayToken({ actorId: "id-mei" });
    const [body, signature] = token.split(".");
    const modifiedBody = Buffer.from(
      JSON.stringify({ actorId: "id-alex" }),
    ).toString("base64url");

    assert.equal(openReplayToken(`${modifiedBody}.${signature}`), undefined);
    assert.notEqual(body, modifiedBody);
  });
});
