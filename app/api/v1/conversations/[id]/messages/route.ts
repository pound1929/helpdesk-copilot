import { z } from "zod";

import { resolveRequestIdentity } from "@/lib/server/auth";
import { answerReplay } from "@/lib/server/copilot";
import { ApiError, errorResponse, json } from "@/lib/server/http";
import { store } from "@/lib/server/store";

export const runtime = "nodejs";
export const maxDuration = 60;

const messageSchema = z.object({
  message: z.string().trim().min(2).max(1200),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const identity = await resolveRequestIdentity(request);
    const { id } = await context.params;
    const conversation = store.conversations.find(
      (candidate) => candidate.id === id,
    );
    if (
      !conversation ||
      conversation.tenantId !== identity.tenantId ||
      conversation.actorId !== identity.id
    ) {
      throw new ApiError(
        404,
        "CONVERSATION_NOT_FOUND",
        "Conversation not found.",
      );
    }
    const input = messageSchema.parse(await request.json());
    return json(
      answerReplay({
        identity,
        conversationId: conversation.id,
        question: input.message,
      }),
    );
  } catch (reason) {
    return errorResponse(reason);
  }
}
