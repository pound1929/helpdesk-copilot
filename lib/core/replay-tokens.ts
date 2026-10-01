import {
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

declare global {
  var helpdeskDemoSigningSecret: string | undefined;
}

function signingSecret() {
  if (process.env.DEMO_SIGNING_SECRET) {
    return process.env.DEMO_SIGNING_SECRET;
  }

  if (process.env.VERCEL) {
    throw new Error("DEMO_SIGNING_SECRET is required on Vercel.");
  }

  globalThis.helpdeskDemoSigningSecret ??= randomBytes(32).toString("hex");
  return globalThis.helpdeskDemoSigningSecret;
}

export function sealReplayToken(payload: object) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", signingSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${signature}`;
}

export function openReplayToken(token: string): unknown {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return undefined;
  }

  const [body, signature] = parts;
  const expected = createHmac("sha256", signingSecret())
    .update(body)
    .digest();
  const received = Buffer.from(signature, "base64url");
  if (
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  ) {
    return undefined;
  }

  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as unknown;
  } catch {
    return undefined;
  }
}
