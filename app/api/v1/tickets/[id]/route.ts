import { resolveRequestIdentity } from "@/lib/server/auth";
import { errorResponse, json } from "@/lib/server/http";
import {
  getVisibleTicket,
  ticketReceiptsFromCookieHeader,
} from "@/lib/server/tickets";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const identity = await resolveRequestIdentity(request);
    const { id } = await context.params;
    return json(
      getVisibleTicket(
        identity,
        id,
        ticketReceiptsFromCookieHeader(request.headers.get("cookie")),
      ),
    );
  } catch (reason) {
    return errorResponse(reason);
  }
}
