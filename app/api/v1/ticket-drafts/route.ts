import { randomUUID } from "node:crypto";
import { z } from "zod";

import { resolveRequestIdentity } from "@/lib/server/auth";
import { errorResponse, json } from "@/lib/server/http";
import { appendAudit } from "@/lib/server/store";
import { createTicketDraft } from "@/lib/server/tickets";

const draftSchema = z.object({
  question: z.string().trim().min(2).max(1200),
  summary: z.string().trim().min(4).max(180),
  category: z.string().trim().min(2).max(80).default("General support"),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
});

export async function POST(request: Request) {
  try {
    const identity = await resolveRequestIdentity(request);
    const input = draftSchema.parse(await request.json());
    const draft = createTicketDraft({
      tenantId: identity.tenantId,
      actorId: identity.id,
      ...input,
    });
    appendAudit({
      tenantId: identity.tenantId,
      actorId: identity.id,
      action: "ticket_draft.created",
      resourceType: "ticket_draft",
      resourceId: draft.id,
      traceId: randomUUID(),
      detail: "Ticket draft prepared; explicit confirmation is required.",
    });
    return json(draft, 201);
  } catch (reason) {
    return errorResponse(reason);
  }
}
