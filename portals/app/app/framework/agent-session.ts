import { agentDraftKey, type AgentScope } from "./agent-interaction-model";

export interface AgentSessionMessage { readonly id: string; readonly role: "user" | "assistant" | "tool" | "system"; readonly body: string }
export interface AgentSessionSnapshot {
  readonly draft: string;
  readonly messages: readonly AgentSessionMessage[];
  readonly dispatch: "idle" | "sending" | "failed";
  readonly error?: string;
}
const empty: AgentSessionSnapshot = Object.freeze({ draft: "", messages: [], dispatch: "idle" });

/** Owner lives above panels/routes. Memory only: refresh and sign-out clear data.
 * Tickets are local concurrency guards, never service receipt revisions.
 */
export function createAgentSessionStore() {
  const sessions = new Map<string, AgentSessionSnapshot>();
  const tickets = new Map<string, symbol>();
  const listeners = new Set<() => void>();
  const emit = () => { for (const listener of listeners) listener(); };
  const key = (scope: AgentScope, conversation: string) => agentDraftKey(scope, conversation);
  return {
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    read(scope: AgentScope, conversation: string) { return sessions.get(key(scope, conversation)) ?? empty; },
    setDraft(scope: AgentScope, conversation: string, draft: string) {
      const id = key(scope, conversation);
      sessions.set(id, { ...(sessions.get(id) ?? empty), draft }); emit();
    },
    begin(scope: AgentScope, conversation: string) {
      const id = key(scope, conversation);
      if (tickets.has(id)) return;
      const ticket = Symbol(id); tickets.set(id, ticket);
      sessions.set(id, { ...(sessions.get(id) ?? empty), dispatch: "sending", error: undefined }); emit();
      return ticket;
    },
    settle(scope: AgentScope, conversation: string, ticket: symbol, result: { messages: readonly AgentSessionMessage[]; submittedDraft: string } | { error: string }) {
      const id = key(scope, conversation);
      if (tickets.get(id) !== ticket) return false;
      tickets.delete(id);
      const previous = sessions.get(id) ?? empty;
      sessions.set(id, "error" in result ? { ...previous, dispatch: "failed", error: result.error }
        : { ...previous, dispatch: "idle", error: undefined, messages: result.messages,
          draft: previous.draft === result.submittedDraft ? "" : previous.draft });
      emit(); return true;
    },
    /** Permission/session changes invalidate pending callbacks and retained content. */
    clear() { tickets.clear(); sessions.clear(); emit(); },
  };
}
export type AgentSessionStore = ReturnType<typeof createAgentSessionStore>;
