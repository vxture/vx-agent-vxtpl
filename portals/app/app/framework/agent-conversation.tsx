"use client";
import type { ReactNode } from "react";
import { AgentComposer, type AgentComposerProps } from "./agent-composer";
import { AgentMessage } from "./agent-message";
import type { AgentScope } from "./agent-interaction-model";
import type { AgentSessionStore } from "./agent-session";
import { useAgentSession } from "./agent-session-react";

export interface AgentConversationConfig {
  readonly title: string;
  readonly empty: string;
  readonly speakers: Readonly<Record<"user" | "assistant" | "tool" | "system", string>>;
  readonly unavailable: string;
  readonly composer: AgentComposerProps["labels"];
}
/** Same conversation surface for main content or an auxiliary region. */
export function AgentConversation({ store, scope, conversationId, config, blocked = false, context, scopeHint, onSend, children }: {
  store: AgentSessionStore; scope: AgentScope; conversationId: string; config: AgentConversationConfig;
  blocked?: boolean; context: ReactNode; scopeHint: string; onSend: AgentComposerProps["onSend"]; children?: ReactNode;
}) {
  const snapshot = useAgentSession(store, scope, conversationId);
  return <section className="min-w-0 space-y-md p-md" aria-label={config.title}>
    <h2 className="text-heading-2">{config.title}</h2>
    {snapshot.messages.length === 0 && <p className="text-body">{config.empty}</p>}
    <div role="log" aria-label={config.title} aria-live="polite" aria-relevant="additions">
      {snapshot.messages.map(m => <AgentMessage key={m.id} role={m.role} speaker={config.speakers[m.role]} body={m.body} unavailableLabel={config.unavailable} />)}
    </div>
    {children}
    {snapshot.error && <p role="status" className="text-body-small">{snapshot.error}</p>}
    <AgentComposer scope={scope} conversationId={conversationId} value={snapshot.draft}
      state={blocked ? "blocked" : snapshot.dispatch === "sending" ? "sending" : snapshot.dispatch === "failed" ? "failed" : snapshot.draft ? "draft" : "empty"}
      labels={config.composer} context={context} scopeHint={scopeHint}
      onValueChange={draft => store.setDraft(scope, conversationId, draft)} onSend={onSend} />
  </section>;
}
