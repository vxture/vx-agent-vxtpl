import { createHash } from "node:crypto";
import { acceptsBrowserOrigin } from "../../../../auth/lib/request-origin";
import { readWorkspaceSession } from "../../../../auth/lib/workspace-session";
import { productPlanes, productRegistrations } from "../../../../product-host/runtime";
import type { IntegrationPermission } from "../../../../product-host/plane-host";
import {
  isDesignatedAcceptanceSession, readPlatformReport, runPlatformProbe,
} from "../../../../platform-demo/verification";
import type { ProbeCommand } from "../../../../platform-demo/types";

export const dynamic = "force-dynamic";

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
}

async function withWorkforce(
  incoming: Request,
  permission: IntegrationPermission,
  handle: (currentScope: () => Promise<string | null>, scope: string, canExecute: () => Promise<boolean>) => Promise<Response>,
) {
  const read = productRegistrations.read("workforce");
  if (read.status !== "ready") return reply({ detail: "运营注册暂不可用" }, 503);
  const { registration } = read;
  if (incoming.method === "POST" && !acceptsBrowserOrigin(incoming, registration.appOrigin)) {
    return reply({ detail: "请求来源不可用" }, 403);
  }

  const headers = new Headers();
  for (const name of ["cookie", "origin", "sec-fetch-site"]) {
    const value = incoming.headers.get(name);
    if (value) headers.set(name, value);
  }
  const request = new Request(new URL("/api/operations/integration/sample", registration.appOrigin), {
    method: incoming.method, headers,
  });
  const currentScope = async () => (await productPlanes.workforceIntegrationScope(request, registration, permission))?.scopeKey ?? null;

  const canExecute = async () => {
    try {
      return !!await productPlanes.workforceIntegrationScope(request, registration, "integration.execute");
    } catch (error) {
      const { WorkforceError } = await import("@vxturestudio/app-framework-server");
      if (error instanceof WorkforceError && error.code === "denied") return false;
      throw error;
    }
  };

  try {
    const scope = await currentScope();
    return scope ? await handle(currentScope, scope, canExecute) : reply({ detail: "当前账号没有相应的接入验收权限" }, 403);
  } catch (error) {
    const { WorkforceError } = await import("@vxturestudio/app-framework-server");
    if (error instanceof WorkforceError && error.code === "denied") return reply({ detail: "当前账号没有相应的接入验收权限" }, 403);
    if (error instanceof WorkforceError && error.code === "conflict") return changed();
    return reply({ detail: "验收会话或运营授权暂不可核验" }, 503);
  }
}

async function acceptanceSession() {
  const session = await readWorkspaceSession();
  if (session.status === "unavailable") throw Error("Acceptance identity unavailable");
  return session.status === "ready" && isDesignatedAcceptanceSession(session) ? session : null;
}

function bindingKey(workforceScope: string, customerScope: string) {
  return createHash("sha256").update(JSON.stringify([workforceScope, customerScope])).digest("hex");
}

function changed() {
  return reply({ code: "WORKSPACE_CHANGED", detail: "运营授权或验收会话已变化，请重新核验" }, 409);
}

export function GET(request: Request) {
  return withWorkforce(request, "integration.read", async (currentScope, scope, canExecute) => {
    const session = await acceptanceSession();
    const [report, executionAllowed] = await Promise.all([readPlatformReport(session), session ? canExecute() : false]);
    if (await currentScope() !== scope || (await acceptanceSession())?.scopeKey !== session?.scopeKey) return changed();
    return reply({ ...report, executionAllowed, scopeKey: session ? bindingKey(scope, session.scopeKey) : null });
  });
}

function readCommand(body: Record<string, unknown>): ProbeCommand | null {
  const { probe, modelCode } = body;
  switch (probe) {
    case "c3-replay":
    case "atlas-inference":
    case "runos-invoke": return { probe };
    case "atlas-model-inference":
      return typeof modelCode === "string" && modelCode.trim() && modelCode.length <= 256
        ? { probe, modelCode: modelCode.trim() }
        : null;
    default: return null;
  }
}

export function POST(request: Request) {
  return withWorkforce(request, "integration.execute", async (currentScope, scope) => {
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return reply({ detail: "验收请求无效" }, 400);
    const payload = body as Record<string, unknown>;
    const command = readCommand(payload);
    if (!command || payload.confirmed !== true || typeof payload.scopeKey !== "string") {
      return reply({ detail: "请选择验收操作并确认执行" }, 400);
    }
    const session = await acceptanceSession();
    if (!session) return reply({ detail: "请登录登记的验收账号并选择指定工作空间" }, 403);
    if (payload.scopeKey !== bindingKey(scope, session.scopeKey)) return changed();

    const { status, result } = await runPlatformProbe(session, command, async () =>
      await currentScope() === scope && (await acceptanceSession())?.scopeKey === session.scopeKey);
    if (await currentScope() !== scope || (await acceptanceSession())?.scopeKey !== session.scopeKey) return changed();
    return reply(result, status);
  });
}
