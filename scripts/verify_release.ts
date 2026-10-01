import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

type ApiEnvelope<T> = {
  data: T;
  requestId: string;
};

type Conversation = {
  id: string;
};

type Answer = {
  state: string;
  content: string;
  citations: Array<{ sourceId: string; title: string }>;
};

type TicketDraft = {
  id: string;
  nonce: string;
  confirmationToken: string;
};

type Ticket = {
  id: string;
  summary: string;
  status: string;
  connectorState: string;
};

type CheckResult = {
  name: string;
  durationMs: number;
};

const port = Number(process.env.RELEASE_VERIFY_PORT ?? 3417);
const externalBaseUrl = process.env.RELEASE_VERIFY_BASE_URL?.replace(/\/$/, "");
const baseUrl = externalBaseUrl ?? `http://127.0.0.1:${port}`;
const results: CheckResult[] = [];
const cookieJar = new Map<string, string>();

function headers(identityId: string) {
  return {
    "Content-Type": "application/json",
    "x-demo-identity": identityId,
  };
}

async function request<T>(
  path: string,
  init: RequestInit & { identityId: string },
) {
  const { identityId, ...requestInit } = init;
  const startedAt = performance.now();
  const response = await fetch(`${baseUrl}${path}`, {
    ...requestInit,
    headers: {
      ...headers(identityId),
      ...(cookieJar.size
        ? { Cookie: [...cookieJar.values()].join("; ") }
        : {}),
      ...requestInit.headers,
    },
  });
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) {
    const [cookie] = setCookie.split(";", 1);
    const [name] = cookie.split("=", 1);
    cookieJar.set(name, cookie);
  }
  const body = (await response.json()) as ApiEnvelope<T> | {
    error: { code: string; message: string };
    requestId: string;
  };
  const durationMs = performance.now() - startedAt;

  assert.equal(
    response.headers.get("cache-control"),
    "private, no-store",
    `${path} must disable private response caching`,
  );
  assert.ok(response.headers.get("x-request-id"), `${path} needs a request ID`);

  return { response, body, durationMs };
}

function data<T>(body: ApiEnvelope<T> | { error: unknown }) {
  assert.ok("data" in body, "Expected a successful API response");
  return body.data;
}

async function check(name: string, run: () => Promise<void>) {
  const startedAt = performance.now();
  await run();
  results.push({ name, durationMs: performance.now() - startedAt });
}

async function createConversation(identityId: string) {
  const result = await request<Conversation>("/api/v1/conversations", {
    method: "POST",
    identityId,
  });
  assert.equal(result.response.status, 201);
  return data(result.body);
}

async function ask(identityId: string, message: string) {
  const conversation = await createConversation(identityId);
  const result = await request<Answer>(
    `/api/v1/conversations/${conversation.id}/messages`,
    {
      method: "POST",
      identityId,
      body: JSON.stringify({ message }),
    },
  );
  assert.equal(result.response.status, 200);
  return { answer: data(result.body), durationMs: result.durationMs };
}

async function createDraft(identityId: string, summary: string) {
  const result = await request<TicketDraft>("/api/v1/ticket-drafts", {
    method: "POST",
    identityId,
    body: JSON.stringify({
      question: summary,
      summary,
      category: "General support",
      priority: "normal",
    }),
  });
  assert.equal(result.response.status, 201);
  return data(result.body);
}

async function confirmDraft(
  identityId: string,
  draft: TicketDraft,
  idempotencyKey: string,
  simulator: "success" | "timeout",
) {
  const result = await request<Ticket>(
    `/api/v1/ticket-drafts/${draft.id}/confirm`,
    {
      method: "POST",
      identityId,
      body: JSON.stringify({
        nonce: draft.nonce,
        idempotencyKey,
        simulator,
        confirmationToken: draft.confirmationToken,
      }),
    },
  );
  assert.equal(result.response.status, 201);
  return data(result.body);
}

function percentile95(values: number[]) {
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.max(0, Math.ceil(sorted.length * 0.95) - 1)];
}

async function waitForServer() {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) {
        return;
      }
    } catch {
      await new Promise((resolveWait) => setTimeout(resolveWait, 200));
    }
  }
  throw new Error("Timed out waiting for the production server.");
}

async function verify() {
  await check("deployment security headers", async () => {
    const response = await fetch(baseUrl);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(
      response.headers.get("referrer-policy"),
      "strict-origin-when-cross-origin",
    );
    assert.equal(
      response.headers.get("permissions-policy"),
      "camera=(), microphone=(), geolocation=()",
    );
    assert.equal(response.headers.get("x-frame-options"), "DENY");
  });

  await check("authorized grounded answer", async () => {
    const { answer } = await ask("id-mei", "VPN 連不上，顯示 VPN-412");
    assert.equal(answer.state, "answered");
    assert.deepEqual(
      answer.citations.map((citation) => citation.sourceId),
      ["src-vpn-ns"],
    );
  });

  await check("restricted evidence suppression", async () => {
    const { answer } = await ask("id-mei", "What does ERP-FI-204 mean?");
    assert.equal(answer.state, "insufficient_evidence");
    assert.equal(answer.citations.length, 0);
    assert.doesNotMatch(
      JSON.stringify(answer),
      /ERP Finance Error Catalog|posting period is closed/i,
    );

    const source = await request<unknown>("/api/v1/sources/src-erp-finance", {
      method: "GET",
      identityId: "id-mei",
    });
    assert.equal(source.response.status, 404);
    assert.doesNotMatch(
      JSON.stringify(source.body),
      /ERP Finance Error Catalog|posting period is closed/i,
    );
  });

  await check("department-authorized evidence", async () => {
    const { answer } = await ask("id-alex", "What does ERP-FI-204 mean?");
    assert.equal(answer.state, "answered");
    assert.deepEqual(
      answer.citations.map((citation) => citation.sourceId),
      ["src-erp-finance"],
    );
  });

  await check("unsupported question abstention", async () => {
    const { answer } = await ask("id-mei", "What is the cafeteria menu today?");
    assert.equal(answer.state, "insufficient_evidence");
    assert.equal(answer.citations.length, 0);
  });

  await check("idempotent confirmed ticket", async () => {
    const summary = `Release verification ${Date.now()}`;
    const draft = await createDraft("id-mei", summary);
    const key = `release-${crypto.randomUUID()}`;
    const first = await confirmDraft("id-mei", draft, key, "success");
    const retry = await confirmDraft("id-mei", draft, key, "success");
    assert.equal(first.id, retry.id);

    const tickets = await request<Ticket[]>("/api/v1/tickets", {
      method: "GET",
      identityId: "id-mei",
    });
    assert.equal(
      data(tickets.body).filter((ticket) => ticket.summary === summary).length,
      1,
    );
  });

  await check("ambiguous connector outcome", async () => {
    const draft = await createDraft(
      "id-mei",
      `Simulated connector timeout ${Date.now()}`,
    );
    const ticket = await confirmDraft(
      "id-mei",
      draft,
      `timeout-${crypto.randomUUID()}`,
      "timeout",
    );
    assert.equal(ticket.status, "queued");
    assert.equal(ticket.connectorState, "simulated_pending");
  });

  const concurrentLatencies: number[] = [];
  await check("five-user concurrent replay", async () => {
    const runs = await Promise.all(
      ["id-mei", "id-alex", "id-lina", "id-sofia", "id-noah"].map(
        async (identityId) => {
          const result = await ask(identityId, "VPN 連不上，顯示 VPN-412");
          concurrentLatencies.push(result.durationMs);
          assert.equal(result.answer.state, "answered");
        },
      ),
    );
    assert.equal(runs.length, 5);
    assert.ok(
      percentile95(concurrentLatencies) <= 10_000,
      "Local five-user replay p95 exceeded 10 seconds",
    );
  });

  const report = {
    generatedAt: new Date().toISOString(),
    profile: externalBaseUrl
      ? `deployed replay verification at ${externalBaseUrl}`
      : "local production build, replay mode, synthetic data",
    checks: results,
    concurrentReplay: {
      samples: concurrentLatencies.length,
      p95Ms: Number(percentile95(concurrentLatencies).toFixed(2)),
      maxMs: Number(Math.max(...concurrentLatencies).toFixed(2)),
      targetMs: 10_000,
    },
    limitations: externalBaseUrl
      ? [
          "Hosted measurements reflect one temporary Vercel preview run.",
          "No live model provider, durable database, or production connector was exercised.",
        ]
      : [
          "Local measurements do not establish hosted Vercel or Neon latency.",
          "No live model provider or production connector was exercised.",
        ],
  };

  const outputDirectory = resolve("reports");
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(
    resolve(outputDirectory, "release-verification.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  console.log(JSON.stringify(report, null, 2));
}

async function main() {
  if (externalBaseUrl) {
    await waitForServer();
    await verify();
    return;
  }

  const server = spawn(
    process.execPath,
    [
      resolve("node_modules/next/dist/bin/next"),
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        DEMO_MODE: "replay",
        DEMO_ALLOW_IDENTITY_SWITCH: "true",
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  let serverOutput = "";
  server.stdout.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });
  server.stderr.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });

  try {
    await waitForServer();
    await verify();
  } catch (error) {
    console.error(serverOutput);
    throw error;
  } finally {
    server.kill("SIGTERM");
  }
}

void main();
