import { z } from "zod";

import { resolveRequestIdentity } from "@/lib/server/auth";
import { errorResponse, json } from "@/lib/server/http";
import {
  confirmDraft,
  serializeTicketReceipt,
  ticketReceiptsFromCookieHeader,
} from "@/lib/server/tickets";

const confirmSchema = z.object({
  nonce: z.string().uuid(),
  idempotencyKey: z.string().min(8).max(120),
  simulator: z.enum(["success", "timeout"]).default("success"),
  confirmationToken: z.string().min(32),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const identity = await resolveRequestIdentity(request);
    const { id } = await context.params;
    const input = confirmSchema.parse(await request.json());
    const receipt = confirmDraft({
      identity,
      draftId: id,
      receipts: ticketReceiptsFromCookieHeader(
        request.headers.get("cookie"),
      ),
      ...input,
    });
    const response = json(receipt.ticket, 201);
    response.headers.append(
      "Set-Cookie",
      serializeTicketReceipt(
        receipt,
        new URL(request.url).protocol === "https:",
      ),
    );
    return response;
  } catch (reason) {
    return errorResponse(reason);
  }
}
