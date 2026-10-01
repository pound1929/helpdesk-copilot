import { z } from "zod";

import { resolveRequestIdentity } from "@/lib/server/auth";
import { ApiError, errorResponse, json } from "@/lib/server/http";
import { canEditKnowledge } from "@/lib/server/policy";
import { documents } from "@/lib/server/seed";

const documentSchema = z.object({
  title: z.string().trim().min(3).max(160),
  content: z.string().trim().min(20).max(1_048_576),
  departmentIds: z.array(z.string()).max(10).default([]),
});

export async function GET(request: Request) {
  try {
    const identity = await resolveRequestIdentity(request);
    return json(
      documents.filter((document) => document.tenantId === identity.tenantId),
    );
  } catch (reason) {
    return errorResponse(reason);
  }
}

export async function POST(request: Request) {
  try {
    const identity = await resolveRequestIdentity(request);
    if (!canEditKnowledge(identity)) {
      throw new ApiError(403, "EDITOR_REQUIRED", "Editor access is required.");
    }
    const input = documentSchema.parse(await request.json());
    return json(
      {
        id: `doc-staged-${Date.now()}`,
        title: input.title,
        status: "staged",
        preview: input.content.slice(0, 220),
        departmentIds: input.departmentIds,
        message: "Parsing preview created. Approval is required before publish.",
      },
      201,
    );
  } catch (reason) {
    return errorResponse(reason);
  }
}
