import "server-only";

import { randomUUID } from "node:crypto";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export function json(data: unknown, status = 200, requestId = randomUUID()) {
  return Response.json(
    { data, requestId },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Request-Id": requestId,
      },
    },
  );
}

export function errorResponse(reason: unknown, requestId = randomUUID()) {
  if (reason instanceof ApiError) {
    return Response.json(
      {
        error: { code: reason.code, message: reason.message },
        requestId,
      },
      {
        status: reason.status,
        headers: {
          "Cache-Control": "private, no-store",
          "X-Request-Id": requestId,
        },
      },
    );
  }

  return Response.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "The request could not be completed.",
      },
      requestId,
    },
    {
      status: 500,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Request-Id": requestId,
      },
    },
  );
}
