import { randomUUID } from "node:crypto";
import type { AiAttachment, RunSnapshot, SubmitCommand } from "@vxturestudio/ai-framework/contracts";
import type { AiActor, AiRuntimePorts, Execution, createAiHttpHandler } from "@vxturestudio/ai-framework-server";
import { BRAND } from "@vxtpl/shared/brand";
import { acceptsBrowserOrigin } from "../auth/lib/request-origin";
import { DISABLED_ASSISTANT_CONFIRMATION_MODES } from "../chat/assistant-confirmation-policy";
import type { ChatExecutionContext } from "../chat/http";
import { CHAT_SCOPE_HEADER, MAX_HISTORY_MESSAGES, MAX_MESSAGE_LENGTH, type ChatFailureEvidence, type ChatMessage, type ChatReply } from "../chat/types";
import { AiAttachmentCapacity, parseAssistantFiles } from "./ai-attachments";

type Operation = Parameters<ReturnType<typeof createAiHttpHandler>>[1];
type Document = { name: string; text: string };

interface Ports {
  store: AiRuntimePorts["store"];
  current(): Promise<{ actor: AiActor; skillAllowed(code: string): boolean } | null>;
  loadAttachments(actor: AiActor, files: readonly AiAttachment[]): Promise<Document[] | null>;
  saveAttachments(actor: AiActor, files: Awaited<ReturnType<typeof parseAssistantFiles>>): Promise<readonly AiAttachment[]>;
  executeChat(request: Request, execution: ChatExecutionContext): Promise<Response>;
  schedule?(work: () => Promise<void>): void;
}

const headers = { "cache-control": "no-store", "x-content-type-options": "nosniff" };
export function assistantJson(value: unknown, status = 200) {
  return Response.json(value, { status, headers });
}

async function readJson(request: Request, limit: number): Promise<unknown> {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" || !request.body) throw Error();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let count = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      count += chunk.value.byteLength;
      if (count > limit) throw Error();
      chunks.push(chunk.value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
}

function canExecute(run: RunSnapshot) {
  return run.status === "queued" || run.status === "cancelling" ||
    (run.status === "running" && !!run.confirmation && run.confirmation.state !== "pending");
}

function canCancel(run: RunSnapshot) {
  return run.status === "queued" || run.status === "awaiting-confirmation";
}

export async function handleAssistant(
  request: Request, operation: string, origin: string, ports: Ports,
): Promise<Response> {
  const { parseSubmitCommand, sameScope } = await import("@vxturestudio/ai-framework/contracts");
  const { createAiHttpHandler, createAiServer } = await import("@vxturestudio/ai-framework-server");
  const write = request.method === "POST";
  if (!acceptsBrowserOrigin(request, origin) || write && request.headers.get("origin") !== origin) {
    return assistantJson({ error: "denied" }, 403);
  }
  const current = await ports.current();
  if (!current) return assistantJson({ error: "denied" }, 401);
  const { actor } = current;
  const match = async () => {
    const latest = await ports.current();
    return latest && latest.actor.principal === actor.principal && sameScope(latest.actor.scope, actor.scope) ? latest : null;
  };

  if (operation === "context" && request.method === "GET") return assistantJson({ scope: actor.scope });
  if (operation === "attachments" && write) {
    let files;
    try {
      files = await parseAssistantFiles(await readJson(request, 16384));
    } catch {
      return assistantJson({ error: "invalid-attachment" }, 400);
    }
    if (!await match()) return assistantJson({ error: "denied" }, 403);
    try {
      const uploaded = await ports.saveAttachments(actor, files);
      return await match() ? assistantJson(uploaded, 201) : assistantJson({ error: "denied" }, 403);
    } catch (error) {
      if (error instanceof AiAttachmentCapacity) return assistantJson({ error: "attachment-capacity" }, 429);
      throw error;
    }
  }

  const optionalPolicy = async (command: SubmitCommand) => {
    const latest = await match();
    const skills = command.options?.skillIds ?? [];
    const mode = command.options?.confirmationMode ?? "ask_always";
    return Boolean(latest && !DISABLED_ASSISTANT_CONFIRMATION_MODES.includes(mode) && skills.length <= 1 &&
      skills.every(code => latest.skillAllowed(code)) && !(skills.length && command.attachments?.length) &&
      command.text.length <= MAX_MESSAGE_LENGTH);
  };
  const server = createAiServer({
    productId: actor.scope.productId, deploymentId: actor.scope.deploymentId, namespace: "assistant",
  }, {
    store: ports.store,
    authorize: async (_actor, action, run) => Boolean(await match() && (action !== "cancel" || !run || canCancel(run))),
    authorizeOptions: (_actor, command) => optionalPolicy(command),
    authorizeAttachments: async (_actor, command) => await optionalPolicy(command) &&
      await ports.loadAttachments(actor, command.attachments ?? []) !== null,
    // Framework commits the bounded audit entry with each scope CAS.
    audit: async () => {},
    execute: task => executeAssistant(task, request, origin, ports),
  });
  const handler = createAiHttpHandler(server, {
    origin, authenticate: async () => (await match())?.actor ?? null,
    csrf: async req => !!req.headers.get(CHAT_SCOPE_HEADER) && !!await match(),
  });

  async function executeQueued(runId: string, signal: AbortSignal) {
    // FW claims at most one action at a time within this verified scope.
    // Older pending work can precede this run, so a wake-up may claim it first.
    for (let index = 0; index < 8 && !signal.aborted; index++) {
      if (!canExecute(await server.snapshot(actor, runId))) break;
      if (!await server.executeNext(actor, signal)) break;
    }
  }
  function schedule(run: RunSnapshot) {
    if (!canExecute(run)) return;
    ports.schedule?.(async () => {
      try {
        await executeQueued(run.runId, AbortSignal.timeout(220_000));
      } catch (error) {
        const { AiServerError } = await import("@vxturestudio/ai-framework-server");
        if (!(error instanceof AiServerError && ["conflict", "denied"].includes(error.code))) {
          console.warn("[assistant] Queued work requires a status check.");
        }
      }
    });
  }

  if (operation === "submit" && write) {
    let command: SubmitCommand;
    try {
      command = parseSubmitCommand(await readJson(request, 32768));
    } catch {
      return assistantJson({ error: "invalid" }, 400);
    }
    if (!await optionalPolicy(command)) return assistantJson({ error: "denied" }, 403);
    try {
      const result = await server.submit(actor, command);
      schedule(result.snapshot);
      return assistantJson(result);
    } catch (error) {
      return runtimeError(error);
    }
  }

  if (operation === "execute" && write) {
    const runId = new URL(request.url).searchParams.get("runId");
    if (!runId) return assistantJson({ error: "invalid" }, 400);
    try {
      const run = await server.snapshot(actor, runId);
      if (ports.schedule) {
        schedule(run);
        return assistantJson(run);
      }
      await executeQueued(run.runId, request.signal);
      return assistantJson(await server.snapshot(actor, run.runId));
    } catch (error) {
      return runtimeError(error);
    }
  }

  const response = await handler(request, operation as Operation);
  if (write && response.ok && ports.schedule && (operation === "confirm" || operation === "cancel")) {
    const result = await response.clone().json() as { snapshot: RunSnapshot };
    schedule(result.snapshot);
  }
  return response;
}

async function runtimeError(error: unknown) {
  const { AiServerError } = await import("@vxturestudio/ai-framework-server");
  if (!(error instanceof AiServerError)) throw error;
  const status = { invalid: 400, denied: 403, conflict: 409, "not-found": 404,
    capacity: 429, unavailable: 503, "recovery-required": 409 }[error.code];
  return assistantJson({ error: error.code }, status);
}

async function executeAssistant(task: Execution, request: Request, origin: string, ports: Ports) {
  if (task.kind === "cancel" || task.kind === "confirm" && "decision" in task.command && task.command.decision === "reject") {
    await task.emit({ type: "run.status", payload: { status: "cancelled" } });
    return;
  }
  const { needsAiConfirmation } = await import("@vxturestudio/ai-framework/contracts");
  const options = task.submission.options;
  const skillCode = options?.skillIds[0];
  // Skill execution always requires confirmation under this product's server policy.
  const requiresConfirmation = needsAiConfirmation(
    options?.confirmationMode ?? "ask_always", skillCode ? "high" : "low", Boolean(skillCode),
  );
  if (task.kind === "submit" && requiresConfirmation) {
    await task.emit({ type: "confirmation.required", payload: {
      id: randomUUID(), operationId: task.run.runId, version: 1, intentId: randomUUID(), expiresAt: Date.now() + 5 * 60_000,
      summary: skillCode ? "确认后使用所选技能并调用模型。" : "确认后将消息和已选附件发送给模型。",
      state: "pending",
    } });
    return;
  }

  const history = task.run.messages.filter(message => message.role === "user" || message.role === "assistant")
    .filter(message => message.text.trim()).slice(-MAX_HISTORY_MESSAGES)
    .map(message => ({ role: message.role, content: message.text.slice(0, MAX_MESSAGE_LENGTH) }) as ChatMessage);
  if (!task.submission.text.trim()) history.push({ role: "user", content: "请根据这次上传的附件回答。" });
  const files = task.submission.attachments ?? [];
  const attachments = files.length ? await ports.loadAttachments(task.actor, files) : [];
  if (!attachments) throw Error("Assistant attachments unavailable");
  const upstream = new Request(new URL("/api/chat", origin), {
    method: "POST", signal: task.signal,
    headers: { "content-type": "application/json", [CHAT_SCOPE_HEADER]: request.headers.get(CHAT_SCOPE_HEADER) ?? "" },
    body: JSON.stringify({ history, skillCode }),
  });
  const taskId = `${BRAND.productCode}-${task.run.runId}`;
  // Store the correlation ID before dispatch so it survives a lost upstream response.
  await task.emit({ type: "message.upsert", payload: {
    id: randomUUID(), role: "system", state: "complete", revision: 1, text: `原执行任务号 ${taskId}`,
  } });
  const response = await ports.executeChat(upstream, {
    taskId,
    attachments: attachments.length ? JSON.stringify(attachments) : undefined,
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null) as { evidence?: ChatFailureEvidence } | null;
    const evidence = result?.evidence;
    const receipts = evidence?.taskId === taskId ? receiptLines(evidence.atlasRequestId, evidence.skill?.callId) : [];
    const uncertain = response.status >= 500;
    if (receipts.length || !uncertain) {
      const notice = uncertain ? "结果待确认。" : response.status === 429 ?
        "请求过于频繁，请稍后再试。" : "当前工作空间无法执行此请求。";
      await task.emit({ type: "message.upsert", payload: {
        id: randomUUID(), role: "system", state: uncertain ? "complete" : "failed", revision: 1,
        text: [notice, ...receipts].join("\n"),
      } });
    }
    if (uncertain) throw Error("Assistant result requires reconciliation");
    await task.emit({ type: "run.status", payload: { status: "failed" } });
    return;
  }
  const reply = await response.json() as ChatReply;
  if (!reply.message?.content?.trim()) throw Error("Assistant reply unavailable");
  await task.emit({ type: "message.upsert", payload: {
    id: randomUUID(), role: "assistant", state: "complete", revision: 1, text: reply.message.content.slice(0, 16000),
  } });
  const receipts = receiptLines(reply.requestId, reply.skill?.callId);
  if (receipts.length) await task.emit({ type: "message.upsert", payload: {
    id: randomUUID(), role: "system", state: "complete", revision: 1, text: receipts.join("\n"),
  } });
  await task.emit({ type: "run.status", payload: { status: "succeeded" } });
}

function receiptLines(atlas: unknown, runos: unknown): string[] {
  const lines = [];
  const isReceiptId = (value: unknown): value is string =>
    typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,159}$/.test(value);
  if (isReceiptId(atlas)) lines.push(`Atlas 回执 ${atlas}`);
  if (isReceiptId(runos)) lines.push(`Runos 回执 ${runos}`);
  return lines;
}
