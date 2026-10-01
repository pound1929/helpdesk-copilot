import { z } from "zod";

import { resolveRequestIdentity } from "@/lib/server/auth";
import { errorResponse, json } from "@/lib/server/http";
import { confirmDraft } from "@/lib/server/tickets";

const confirmSchema = z.object({
  nonce: z.string().uuid(),
  idempotencyKey: z.string().min(8).max(120),
  simulator: z.enum(["success", "timeout"]).default("success"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const identity = await resolveRequestIdentity(request);
    const { id } = await context.params;
    const input = confirmSchema.parse(await request.json());
    const ticket = confirmDraft({
      identity,
      draftId: id,
      ...input,
    });
    return json(ticket, 201);
  } catch (reason) {
    return errorResponse(reason);
  }
}
