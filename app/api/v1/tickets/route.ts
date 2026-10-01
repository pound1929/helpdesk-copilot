import { resolveRequestIdentity } from "@/lib/server/auth";
import { errorResponse, json } from "@/lib/server/http";
import { visibleTickets } from "@/lib/server/tickets";

export async function GET(request: Request) {
  try {
    const identity = await resolveRequestIdentity(request);
    return json(visibleTickets(identity));
  } catch (reason) {
    return errorResponse(reason);
  }
}
