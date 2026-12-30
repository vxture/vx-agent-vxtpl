import { parseAiAttachments, parseRunSnapshot, parseScope } from "@vxturestudio/ai-framework/contracts";
import { createAiSession, type AiDiscussion, type AiSessionAdapter, type AiSessionJournal } from "@vxturestudio/ai-framework/controller";
import { CHAT_SCOPE_HEADER } from "./types";
import { ChatRequestError } from "./client";
import { BRAND } from "@vxtpl/shared/brand";

export const assistantDiscussion: AiDiscussion = { key: "workspace", label: "当前工作空间", revision: null };
const prefix = "/api/assistant/";

export function createDurableAssistantTransport(scopeKey: string, onAccessFailure: (error: unknown, scopeKey: string) => boolean) {
  async function request<T>(operation: string, signal: AbortSignal, body?: object): Promise<T> {
    const response = await fetch(prefix + operation, {
      method: body ? "POST" : "GET", cache: "no-store", signal,
      headers: { [CHAT_SCOPE_HEADER]: scopeKey, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
      const body: { error?: unknown } | null = await response.json().catch(() => null);
      const code = typeof body?.error === "string" ? body.error : undefined;
      const message = code === "attachment-capacity"
        ? "\u5f53\u524d\u5de5\u4f5c\u7a7a\u95f4\u7684\u9644\u4ef6\u6570\u91cf\u5df2\u8fbe\u4e0a\u9650\uff0c\u8bf7\u7b49\u5f85\u65e7\u9644\u4ef6\u8fc7\u671f\u540e\u518d\u8bd5\u3002"
        : "\u534f\u4f5c\u8bf7\u6c42\u672a\u5b8c\u6210\u3002";
      const error = new ChatRequestError(response.status, code, message);
      if (response.status === 401) onAccessFailure(error, scopeKey);
      throw error;
    }
    return response.json() as Promise<T>;
  }

  const execute = (runId: string, signal: AbortSignal) =>
    request<unknown>("execute?runId=" + encodeURIComponent(runId), signal, {}).then(parseRunSnapshot);
  async function dispatch(operation: string, body: object, signal: AbortSignal) {
    const result = await request<{ receipt: unknown; snapshot: unknown }>(operation, signal, body);
    return { receipt: result.receipt, snapshot: parseRunSnapshot(result.snapshot) };
  }
  const adapter: AiSessionAdapter = {
    submit: (command, _discussion, signal) => dispatch("submit", command, signal),
    confirm: (command, signal) => dispatch("confirm", command, signal),
    cancel: (command, signal) => dispatch("cancel", command, signal),
    reconcileSubmit: (command, signal) => request("reconcile", signal, command),
    reconcileConfirmation: (command, signal) => request("reconcile-confirmation", signal, command),
    reconcileCancel: (command, signal) => request("reconcile-cancel", signal, command),
    snapshot: (runId, signal) => request("snapshot?runId=" + encodeURIComponent(runId), signal),
    async history(signal) {
      const rows = await request<Omit<Awaited<ReturnType<AiSessionAdapter["history"]>>[number], "discussion">[]>("history", signal);
      return rows.map(row => ({ ...row, discussion: assistantDiscussion }));
    },
  };

  return {
    async open(signal: AbortSignal) {
      const context = await request<{ scope: unknown }>("context", signal);
      const scope = parseScope(context.scope);
      const key = [BRAND.productCode, "assistant", scopeKey, "durable", scope.deploymentId, scope.plane, scope.generation].join(":");
      const journal: AiSessionJournal = {
        read: () => JSON.parse(sessionStorage.getItem(key) ?? "null"),
        write: (_scope, value) => sessionStorage.setItem(key, JSON.stringify(value)),
      };
      return createAiSession({ scope, adapter, journal, discussion: assistantDiscussion });
    },
    execute,
    async upload(files: readonly File[], signal: AbortSignal) {
      const payload = await Promise.all(files.map(async file => ({
        name: file.name,
        data: btoa(String.fromCharCode(...new Uint8Array(await file.arrayBuffer()))),
      })));
      return parseAiAttachments(await request("attachments", signal, payload));
    },
  };
}

export type DurableAssistantTransport = ReturnType<typeof createDurableAssistantTransport>;
