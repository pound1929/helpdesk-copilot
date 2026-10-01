import "server-only";

import { cookies } from "next/headers";

import type { Identity } from "@/lib/domain";
import { identities } from "@/lib/server/seed";

const defaultIdentityId = "id-mei";

export function getIdentity(identityId?: string | null): Identity {
  return (
    identities.find((identity) => identity.id === identityId) ??
    identities.find((identity) => identity.id === defaultIdentityId)!
  );
}

export async function getCurrentIdentity() {
  const cookieStore = await cookies();
  return getIdentity(cookieStore.get("demo_identity")?.value);
}

export async function resolveRequestIdentity(request: Request) {
  const allowSwitch =
    process.env.DEMO_MODE !== "live" &&
    process.env.DEMO_ALLOW_IDENTITY_SWITCH !== "false";
  const cookieHeader = request.headers.get("cookie") ?? "";
  const cookieIdentity = cookieHeader
    .split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith("demo_identity="))
    ?.split("=")[1];
  const headerIdentity = request.headers.get("x-demo-identity");

  return getIdentity(
    allowSwitch ? headerIdentity ?? cookieIdentity : defaultIdentityId,
  );
}

export function publicIdentities() {
  return identities.map(
    ({ id, name, nameZh, tenantName, roles, accent, departmentIds }) => ({
      id,
      name,
      nameZh,
      tenantName,
      roles,
      accent,
      departmentIds,
    }),
  );
}
