import { resolveRequestIdentity } from "@/lib/server/auth";
import { errorResponse, json } from "@/lib/server/http";
import {
  ticketReceiptsFromCookieHeader,
  visibleTickets,
} from "@/lib/server/tickets";

export async function GET(request: Request) {
  try {
    const identity = await resolveRequestIdentity(request);
    return json(
      visibleTickets(
        identity,
        ticketReceiptsFromCookieHeader(request.headers.get("cookie")),
      ),
    );
  } catch (reason) {
    return errorResponse(reason);
  }
}
