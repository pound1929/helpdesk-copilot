import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  authorizedReplaySources,
  matchReplayScenario,
} from "@/lib/core/replay";
import {
  identities,
  replayScenarios,
  sources,
} from "@/lib/fixtures/demo-data";

const mei = identities.find((identity) => identity.id === "id-mei")!;
const alex = identities.find((identity) => identity.id === "id-alex")!;

describe("replay retrieval", () => {
  test("matches a bilingual issue-code scenario deterministically", () => {
    const scenario = matchReplayScenario(
      "VPN 連不上，顯示 VPN-412",
      replayScenarios,
    );
    assert.equal(scenario?.id, "replay-vpn-zh");
    assert.equal(scenario?.answerState, "answered");
  });

  test("returns no scenario for an unsupported cafeteria question", () => {
    assert.equal(
      matchReplayScenario("What is the cafeteria menu?", replayScenarios),
      undefined,
    );
  });

  test("removes restricted evidence before answer construction", () => {
    const scenario = matchReplayScenario("ERP-FI-204", replayScenarios)!;
    assert.deepEqual(
      authorizedReplaySources(mei, scenario, sources).map((item) => item.id),
      [],
    );
    assert.deepEqual(
      authorizedReplaySources(alex, scenario, sources).map((item) => item.id),
      ["src-erp-finance"],
    );
  });
});
