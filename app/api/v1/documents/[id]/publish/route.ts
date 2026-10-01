import { resolveRequestIdentity } from "@/lib/server/auth";
import { ApiError, errorResponse, json } from "@/lib/server/http";
import { canEditKnowledge } from "@/lib/server/policy";
import { documents } from "@/lib/server/seed";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const identity = await resolveRequestIdentity(request);
    if (!canEditKnowledge(identity)) {
      throw new ApiError(403, "EDITOR_REQUIRED", "Editor access is required.");
    }
    const { id } = await context.params;
    const document = documents.find(
      (candidate) =>
        candidate.id === id && candidate.tenantId === identity.tenantId,
    );
    if (!document) {
      throw new ApiError(404, "DOCUMENT_NOT_FOUND", "Document not found.");
    }
    return json({
      ...document,
      status: "published",
      message: "Approved version published atomically.",
    });
  } catch (reason) {
    return errorResponse(reason);
  }
}
