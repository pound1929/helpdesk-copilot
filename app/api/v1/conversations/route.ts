import { randomUUID } from "node:crypto";

import { resolveRequestIdentity } from "@/lib/server/auth";
import { createConversation } from "@/lib/server/conversations";
import { errorResponse, json } from "@/lib/server/http";
import { appendAudit } from "@/lib/server/store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const identity = await resolveRequestIdentity(request);
    const conversation = createConversation(identity);
    appendAudit({
      tenantId: identity.tenantId,
      actorId: identity.id,
      action: "conversation.created",
      resourceType: "conversation",
      resourceId: conversation.id,
      traceId: randomUUID(),
      detail: "Authorized replay conversation created.",
    });
    return json(conversation, 201);
  } catch (reason) {
    return errorResponse(reason);
  }
}
