import { resolveRequestIdentity } from "@/lib/server/auth";
import { ApiError, errorResponse, json } from "@/lib/server/http";
import { canAccessSource } from "@/lib/server/policy";
import { sources } from "@/lib/server/seed";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const identity = await resolveRequestIdentity(request);
    const { id } = await context.params;
    const source = sources.find((candidate) => candidate.id === id);
    if (!source || !canAccessSource(identity, source)) {
      throw new ApiError(404, "SOURCE_NOT_FOUND", "Source not found.");
    }
    return json(source);
  } catch (reason) {
    return errorResponse(reason);
  }
}
