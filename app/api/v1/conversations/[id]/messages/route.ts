import { z } from "zod";

import { resolveRequestIdentity } from "@/lib/server/auth";
import { answerReplay } from "@/lib/server/copilot";
import { resolveConversation } from "@/lib/server/conversations";
import { errorResponse, json } from "@/lib/server/http";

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
    const conversation = resolveConversation(identity, id);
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
