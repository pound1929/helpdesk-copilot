import { z } from "zod";

import { resolveRequestIdentity } from "@/lib/server/auth";
import { errorResponse, json } from "@/lib/server/http";
import { appendAudit, makeId, store } from "@/lib/server/store";

const feedbackSchema = z.object({
  helpful: z.boolean(),
  reason: z.string().trim().min(2).max(400),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const identity = await resolveRequestIdentity(request);
    const { id } = await context.params;
    const input = feedbackSchema.parse(await request.json());
    const feedback = {
      id: makeId("feedback"),
      answerId: id,
      actorId: identity.id,
      ...input,
      createdAt: new Date().toISOString(),
    };
    store.feedback.push(feedback);
    appendAudit({
      tenantId: identity.tenantId,
      actorId: identity.id,
      action: "answer.feedback_recorded",
      resourceType: "answer",
      resourceId: id,
      traceId: makeId("trace"),
      detail: "Feedback was queued for expert review; it cannot publish knowledge.",
    });
    return json(feedback, 201);
  } catch (reason) {
    return errorResponse(reason);
  }
}
