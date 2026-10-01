import "server-only";

import { randomUUID } from "node:crypto";
import { z } from "zod";

import { openReplayToken, sealReplayToken } from "@/lib/core/replay-tokens";
import type { Conversation, Identity } from "@/lib/domain";
import { ApiError } from "@/lib/server/http";

const conversationTokenSchema = z.object({
  kind: z.literal("conversation"),
  tenantId: z.string().min(1),
  actorId: z.string().min(1),
  createdAt: z.iso.datetime(),
  nonce: z.uuid(),
});

export function createConversation(identity: Identity): Conversation {
  const payload = {
    kind: "conversation" as const,
    tenantId: identity.tenantId,
    actorId: identity.id,
    createdAt: new Date().toISOString(),
    nonce: randomUUID(),
  };

  return {
    id: `conversation.${sealReplayToken(payload)}`,
    tenantId: payload.tenantId,
    actorId: payload.actorId,
    createdAt: payload.createdAt,
  };
}

export function resolveConversation(identity: Identity, id: string) {
  const token = id.startsWith("conversation.")
    ? id.slice("conversation.".length)
    : "";
  const result = conversationTokenSchema.safeParse(openReplayToken(token));
  if (
    !result.success ||
    result.data.tenantId !== identity.tenantId ||
    result.data.actorId !== identity.id
  ) {
    throw new ApiError(
      404,
      "CONVERSATION_NOT_FOUND",
      "Conversation not found.",
    );
  }

  return {
    id,
    tenantId: result.data.tenantId,
    actorId: result.data.actorId,
    createdAt: result.data.createdAt,
  };
}
