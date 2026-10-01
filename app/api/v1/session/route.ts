import { NextResponse } from "next/server";
import { z } from "zod";

import { getIdentity, publicIdentities } from "@/lib/server/auth";
import { ApiError, errorResponse, json } from "@/lib/server/http";

const sessionSchema = z.object({ identityId: z.string().min(1).max(80) });

export async function GET() {
  return json({ identities: publicIdentities() });
}

export async function POST(request: Request) {
  try {
    const input = sessionSchema.parse(await request.json());
    const identity = getIdentity(input.identityId);
    if (identity.id !== input.identityId) {
      throw new ApiError(404, "IDENTITY_NOT_FOUND", "Demo identity not found.");
    }
    const response = NextResponse.json({
      data: {
        id: identity.id,
        name: identity.name,
        tenantName: identity.tenantName,
        roles: identity.roles,
      },
    });
    response.cookies.set("demo_identity", identity.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 8,
      path: "/",
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (reason) {
    return errorResponse(reason);
  }
}
