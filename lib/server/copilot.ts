import "server-only";

import { randomUUID } from "node:crypto";

import type {
  CopilotAnswer,
  Identity,
} from "@/lib/domain";
import {
  authorizedReplaySources,
  matchReplayScenario,
} from "@/lib/core/replay";
import { replayScenarios, sources } from "@/lib/server/seed";
import { appendAudit, makeId } from "@/lib/server/store";

export function answerReplay(input: {
  identity: Identity;
  conversationId: string;
  question: string;
}): CopilotAnswer {
  const traceId = randomUUID();
  const scenario = matchReplayScenario(input.question, replayScenarios);

  if (!scenario) {
    const answer: CopilotAnswer = {
      id: makeId("answer"),
      conversationId: input.conversationId,
      state: "insufficient_evidence",
      content:
        "I couldn’t find approved evidence that answers this safely. I can prepare a ticket with your question and the steps already attempted.",
      citations: [],
      category: "General support",
      recorded: true,
      nextAction: "create_ticket",
      traceId,
      createdAt: new Date().toISOString(),
    };
    appendAudit({
      tenantId: input.identity.tenantId,
      actorId: input.identity.id,
      action: "answer.abstained",
      resourceType: "answer",
      resourceId: answer.id,
      traceId,
      detail: "No authorized replay evidence matched the question.",
    });
    return answer;
  }

  const allowedSources = authorizedReplaySources(
    input.identity,
    scenario,
    sources,
  );
  if (allowedSources.length !== scenario.sourceIds.length) {
    const answer: CopilotAnswer = {
      id: makeId("answer"),
      conversationId: input.conversationId,
      state: "insufficient_evidence",
      content:
        "I don’t have authorized evidence to answer this request. I can prepare a service desk ticket without revealing restricted material.",
      citations: [],
      category: "Restricted request",
      recorded: true,
      nextAction: "create_ticket",
      traceId,
      createdAt: new Date().toISOString(),
    };
    appendAudit({
      tenantId: input.identity.tenantId,
      actorId: input.identity.id,
      action: "answer.access_denied",
      resourceType: "answer",
      resourceId: answer.id,
      traceId,
      detail: "Required evidence was not authorized for the active identity.",
    });
    return answer;
  }

  const answer: CopilotAnswer = {
    id: makeId("answer"),
    conversationId: input.conversationId,
    state: scenario.answerState,
    content: scenario.answer,
    citations: allowedSources.map((source) => ({
      sourceId: source.id,
      title: source.title,
      section: source.section,
      excerpt: source.excerpt,
    })),
    category: scenario.category,
    recorded: true,
    nextAction:
      scenario.answerState === "clarification_needed" ? "clarify" : "none",
    traceId,
    createdAt: new Date().toISOString(),
  };

  appendAudit({
    tenantId: input.identity.tenantId,
    actorId: input.identity.id,
    action: "answer.returned",
    resourceType: "answer",
    resourceId: answer.id,
    traceId,
    detail: `Recorded scenario ${scenario.id} returned with ${allowedSources.length} authorized source(s).`,
  });

  return answer;
}
