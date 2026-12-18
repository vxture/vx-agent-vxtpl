"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "../../../../ds";
import { createChatAgentAdapter, type ChatAgentBinding, type ChatAgentEvidence } from "../../../../chat/agent-adapter";
import type { ChatContext } from "../../../../chat/client";
import { AgentConversation } from "../../../../framework/agent-conversation";
import { agentConversationDefaults } from "../../../../framework/agent-config";
import { useAgentSessionStore } from "../../../../framework/agent-session-provider";

export function AgentLiveVerification({ binding }: { binding: ChatAgentBinding }) {
  const store = useAgentSessionStore(); const router = useRouter();
  const [context, setContext] = React.useState<ChatContext>();
  const [model, setModel] = React.useState("");
  const [evidence, setEvidence] = React.useState<ChatAgentEvidence>();
  const [notice, setNotice] = React.useState("");
  const current = React.useRef(binding); current.current = binding;
  const selected = React.useRef(model); selected.current = model;
  const adapter = React.useMemo(() => createChatAgentAdapter({ store, binding: () => current.current, options: () => ({ modelCode: selected.current }),
    onInvalidate: () => { setContext(undefined); setEvidence(undefined); router.refresh(); },
    onEvidence: (_, value) => setEvidence(value),
  }), [store, router]);
  React.useEffect(() => { setContext(undefined); setEvidence(undefined); }, [binding.scopeKey]);
  return <div className="space-y-md">
    <p>Requests use the existing authorized chat endpoint. Model calls may consume workspace quota.</p>
    <Button onClick={async () => {
      try {
        const next = await adapter.readContext();
        if (next.scopeKey !== current.current.scopeKey) { store.clear(); router.refresh(); return; }
        setContext(next); setModel(next.models.find(m => m.allowed)?.code ?? ""); setNotice("");
      } catch (error) { setContext(undefined); setNotice(error instanceof Error ? error.message : "Unable to read context"); }
    }}>Read authorized model catalog</Button>
    <p role="status">{notice}</p>
    {context && <><p>Catalog provenance: {context.atlasSource ?? "unreported"}</p><label>Model <select aria-label="Authorized model" value={model} onChange={e => setModel(e.currentTarget.value)}>
      {context.models.filter(m => m.allowed).map(m => <option key={m.code} value={m.code}>{m.label}</option>)}
    </select></label></>}
    <AgentConversation store={store} scope={binding.scope} conversationId="authorized-verification" config={agentConversationDefaults}
      blocked={!context?.productAccess || !model || context.atlasSource !== "live"} context={binding.scope.workspaceId}
      scopeHint="Verified workspace only. Cancellation and run-status polling are not supported by this endpoint."
      onSend={adapter.send} />
    {evidence && <section aria-label="Service evidence"><p>Reply provenance: {evidence.provenance}</p><p>Request: {evidence.requestId ?? "unreported"}</p><p>Task: {evidence.taskId ?? "unreported"}</p>
      {evidence.skill && <p>Skill receipt: {evidence.skill.status} / {evidence.skill.callId ?? "unreported"}</p>}
    </section>}
  </div>;
}
