import { parseAiAttachments, parseRunSnapshot, parseScope } from "@vxturestudio/ai-framework/contracts";
import { createAiSession, type AiDiscussion, type AiSessionAdapter, type AiSessionJournal } from "@vxturestudio/ai-framework/controller";
import { CHAT_SCOPE_HEADER } from "./types";
import { ChatRequestError } from "./client";
import { journalKey } from "./assistant-journal";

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
      const error = new ChatRequestError(response.status, undefined, "协作请求未完成。");
      if (response.status === 401) onAccessFailure(error, scopeKey);
      throw error;
    }
    return response.json() as Promise<T>;
  }

  const execute = (runId: string, signal: AbortSignal) =>
    request<unknown>("execute?runId=" + encodeURIComponent(runId), signal, {}).then(parseRunSnapshot);
  async function dispatch(operation: string, body: object, signal: AbortSignal) {
    const result = await request<{ receipt: unknown; snapshot: unknown }>(operation, signal, body);
    const snapshot = parseRunSnapshot(result.snapshot);
    // The committed receipt is useful even if the execution request disconnects.
    const latest = await execute(snapshot.runId, signal).catch(() => snapshot);
    return { receipt: result.receipt, snapshot: latest };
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
      const key = [journalKey(scopeKey), "durable", scope.deploymentId, scope.plane, scope.generation].join(":");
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
