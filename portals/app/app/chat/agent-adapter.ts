import { ChatRequestError, readChatContext, requestChatTurn, type ChatContext } from "./client";
import { MAX_HISTORY_MESSAGES, MAX_MESSAGE_LENGTH, type ChatMessage, type ChatOptions, type ChatReply } from "./types";
import type { AgentComposerRequest } from "../framework/agent-composer";
import { sameAgentScope, type AgentScope } from "../framework/agent-interaction-model";
import type { AgentSessionStore } from "../framework/agent-session";

/** Existing chat protocol has no run revision, cancellation, confirmation or poll API. */
export const CHAT_AGENT_SUPPORT = Object.freeze({ conversation: true, runReceipts: false, cancellation: false, confirmation: false, statusQuery: false, artifacts: false });
export interface ChatAgentBinding { readonly scope: AgentScope; readonly scopeKey: string }
export interface ChatAgentEvidence {
  readonly provenance: "live" | "mock";
  readonly requestId?: string;
  readonly taskId?: string;
  readonly skill?: ChatReply["skill"];
}
export interface ChatAgentTransport {
  context: () => Promise<ChatContext>;
  turn: (history: ChatMessage[], scopeKey: string, options: ChatOptions) => Promise<ChatReply>;
}

/** The host supplies a server-authenticated binding, never derives identity from labels.
 * Re-read context before each explicit send. Recovery reads only; it never calls send.
 */
export function createChatAgentAdapter({ store, binding, options, onInvalidate, onEvidence,
  transport = { context: readChatContext, turn: requestChatTurn } }: {
  store: AgentSessionStore;
  binding: () => ChatAgentBinding | undefined;
  options: () => ChatOptions;
  onInvalidate: () => void;
  onEvidence?: (conversationId: string, evidence: ChatAgentEvidence) => void;
  transport?: ChatAgentTransport;
}) {
  let serial = 0;
  function current(expected: ChatAgentBinding) {
    const active = binding();
    return active && active.scopeKey === expected.scopeKey && sameAgentScope(active.scope, expected.scope);
  }
  return {
    readContext: transport.context,
    async send(request: AgentComposerRequest) {
      const expected = binding();
      if (!expected || !sameAgentScope(expected.scope, request.scope)) throw new Error("Workspace context changed; review before sending.");
      if (!request.draft.trim() || request.draft.length > MAX_MESSAGE_LENGTH) throw new Error("Message is empty or exceeds the chat limit.");
      const previous = store.read(request.scope, request.conversationId);
      const selectedOptions = options();
      const ticket = store.begin(request.scope, request.conversationId);
      if (!ticket) return;
      try {
        const context = await transport.context();
        if (!current(expected)) throw new Error("Workspace context changed.");
        if (context.scopeKey !== expected.scopeKey || !context.productAccess) {
          store.clear(); onInvalidate(); throw new Error("Workspace access changed; refresh access before sending.");
        }
        const history: ChatMessage[] = previous.messages
          .filter((m): m is typeof m & { role: "user" | "assistant" } => m.role === "user" || m.role === "assistant")
          .map(m => ({ role: m.role, content: m.body }));
        const user = { id: `user-${++serial}`, role: "user" as const, body: request.draft.trim() };
        const reply = await transport.turn([...history, { role: "user" as const, content: user.body }].slice(-MAX_HISTORY_MESSAGES), expected.scopeKey, selectedOptions);
        if (!current(expected)) return;
        const accepted = store.settle(request.scope, request.conversationId, ticket, {
          submittedDraft: request.draft,
          messages: [...previous.messages, user, { id: `assistant-${++serial}`, role: "assistant", body: reply.message.content }],
        });
        if (accepted) onEvidence?.(request.conversationId, { provenance: reply.mode === "atlas" ? "live" : "mock", requestId: reply.requestId, taskId: reply.taskId, skill: reply.skill });
      } catch (error) {
        if (current(expected) && error instanceof ChatRequestError && [401, 403, 409].includes(error.status)) {
          store.clear(); onInvalidate();
        } else {
          store.settle(request.scope, request.conversationId, ticket, { error: error instanceof Error ? error.message : "Unable to read reply; execution outcome is unverified." });
        }
        throw error;
      } finally {
        // A stale host binding cannot retain an indefinitely busy hidden session.
        if (!current(expected)) store.settle(request.scope, request.conversationId, ticket, { error: "Workspace context changed; result not applied." });
      }
    },
  };
}
