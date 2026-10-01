import { z } from "zod";

import { resolveRequestIdentity } from "@/lib/server/auth";
import { ApiError, errorResponse, json } from "@/lib/server/http";
import { evaluationRuns } from "@/lib/server/seed";

const importSchema = z.object({
  name: z.string().min(3).max(120),
  datasetHash: z.string().min(8).max(128),
  configuration: z.string().min(3).max(300),
});

export async function GET(request: Request) {
  try {
    const identity = await resolveRequestIdentity(request);
    if (
      !identity.roles.includes("admin") &&
      !identity.roles.includes("editor")
    ) {
      throw new ApiError(403, "REVIEWER_REQUIRED", "Reviewer access is required.");
    }
    return json(evaluationRuns);
  } catch (reason) {
    return errorResponse(reason);
  }
}

export async function POST(request: Request) {
  try {
    const identity = await resolveRequestIdentity(request);
    if (!identity.roles.includes("admin")) {
      throw new ApiError(403, "ADMIN_REQUIRED", "Admin access is required.");
    }
    const input = importSchema.parse(await request.json());
    return json(
      {
        id: `eval-import-${Date.now()}`,
        ...input,
        status: "imported",
      },
      201,
    );
  } catch (reason) {
    return errorResponse(reason);
  }
}
