"use client";
import * as React from "react";
import Link from "next/link";
import { Button, Stack } from "../../../../ds";
import { ProductHeader } from "../../../../framework/product-chrome";
import { WorkspaceRegions } from "../../../../framework/workspace-regions";
import { AgentConversation } from "../../../../framework/agent-conversation";
import { agentAssemblyExamples } from "../../../../framework/agent-config";
import { useAgentSessionStore } from "../../../../framework/agent-session-provider";
import { AgentActionConfirmation } from "../../../../framework/agent-confirmation";
import { AgentArtifactReference, AgentContextSummary, AgentRecovery } from "../../../../framework/agent-resources";
import type { AgentDecisionState } from "../../../../framework/agent-interaction-model";

/** Explicit local interaction sample; contains no service execution claims. */
export default function AgentWorkspaceSample() {
  const store = useAgentSessionStore();
  const [profile, setProfile] = React.useState<keyof typeof agentAssemblyExamples>("workspace");
  const [workspace, setWorkspace] = React.useState("a");
  const [left, setLeft] = React.useState(true);
  const [right, setRight] = React.useState(true);
  const [wide, setWide] = React.useState(false);
  const [placement, setPlacement] = React.useState<"main" | "side">("main");
  const [decision, setDecision] = React.useState<AgentDecisionState>("pending");
  const [expiry, setExpiry] = React.useState(() => Date.now() + 60000);
  const [failRecovery, setFailRecovery] = React.useState(false);
  const config = agentAssemblyExamples[profile];
  const scope = { actorId: "local-verifier", workspaceId: workspace, contextVersion: profile };
  const binding = { scope, operationId: "local-confirmation", operationVersion: String(expiry), expiresAt: expiry };
  const conversation = <AgentConversation store={store} scope={scope} conversationId="assembly" config={config.conversation}
    context={config.context} scopeHint="Local fixture only. No model or tool execution."
    onSend={async request => {
      const previous = store.read(scope, request.conversationId); const ticket = store.begin(scope, request.conversationId);
      if (!ticket) return;
      store.settle(scope, request.conversationId, ticket, { submittedDraft: request.draft, messages: [...previous.messages,
        { id: crypto.randomUUID(), role: "user", body: request.draft },
        { id: crypto.randomUUID(), role: "system", body: "Local interaction recorded. No model or tool was called." }] });
    }} />;
  return <WorkspaceRegions
    left={{ title: config.resources, open: left, onOpenChange: setLeft, showHeading: true, content: <div className="p-md"><p>Local scope: {workspace}</p><Link href="/system/frameworks/agent">Interaction controls</Link></div> }}
    right={{ title: placement === "side" ? config.conversation.title : "Context and actions", open: right, onOpenChange: setRight, wide, showHeading: true, content: placement === "side" ? conversation : <Stack gap="md" className="p-md">
      <AgentContextSummary scope={scope} activeScope={scope} state="current" title={config.context} scopeLabel={`Local workspace ${workspace}`}
        resources={[{ id: "framework", title: "Framework resources", version: "local", href: "/system/frameworks/resources" }]}
        labels={{ current: "Current", changed: "Changed", stale: "Stale", unavailable: "Unavailable" }} notice="Only explicitly selected authorized resources enter context." />
      <AgentActionConfirmation binding={binding} current={binding} state={decision} now={Date.now()} title="Local confirmation example"
        impact="Demonstrates a one-record change. This sample performs no write."
        notice="Approval is a decision, not execution success. Server authorization is always required."
        labels={{ pending: "Pending", submitting: "Submitting", approved: "Approved locally", rejected: "Rejected locally", expired: "Expired", approve: "Approve example", reject: "Reject example", failed: "Decision failed" }}
        onDecision={async next => { await new Promise(resolve => setTimeout(resolve, 500)); setDecision(next === "approve" ? "approved" : "rejected"); }} />
      <Button onClick={() => { setExpiry(Date.now() + 5000); setDecision("pending"); }}>Reset with 5-second expiry</Button>
      <AgentArtifactReference artifact={{ id: "reference", scope, state: "draft", title: "Framework reference", version: "local", sourceId: "framework", previewHref: "/system/frameworks/resources" }} activeScope={scope}
        description="A reference preview; no generated artifact is claimed." labels={{ draft: "Draft", processing: "Processing", ready: "Ready", partial: "Partial", unavailable: "Unavailable", open: "Open", preview: "Preview reference" }} />
      <AgentRecovery reason="connection" title="Read recovery example" description="Reads only. Does not repeat a tool or a write." actionLabel="Check again"
        failureLabel="Read failed; no action replayed" onRecover={() => { if (failRecovery) throw new Error("Local read failure"); }} />
      <label><input type="checkbox" checked={failRecovery} onChange={e => setFailRecovery(e.currentTarget.checked)} />Fail recovery read</label>
    </Stack> }}
    renderHeader={(actions) => <ProductHeader workspace actions={actions} />}>
      <Stack gap="md"><h1 className="text-heading-1">{config.title}</h1><p>Local composition fixture. Two configurations, one component implementation.</p>
        <div className="flex flex-wrap gap-md">
          <label>Configuration <select aria-label="Configuration" value={profile} onChange={e => { setProfile(e.currentTarget.value as typeof profile); setDecision("pending"); }}><option value="workspace">Workspace</option><option value="records">Records</option></select></label>
          <label>Workspace <select aria-label="Workspace" value={workspace} onChange={e => { setWorkspace(e.currentTarget.value); setDecision("pending"); }}><option value="a">A</option><option value="b">B</option></select></label>
          <label>Conversation placement <select aria-label="Conversation placement" value={placement} onChange={e => { setPlacement(e.currentTarget.value as typeof placement); setRight(true); }}><option value="main">Main</option><option value="side">Assistant</option></select></label>
          <Button variant="outline" onClick={() => setLeft(!left)}>Toggle resources</Button><Button variant="outline" onClick={() => setRight(!right)}>Toggle context</Button>
          <Button variant="outline" onClick={() => setWide(!wide)}>Toggle wide context</Button>
          <Button variant="outline" onClick={() => store.clear()}>Clear session memory</Button>
          <Link href="/system/frameworks/agent/live">Authorized service verification</Link>
        </div>{placement === "main" ? conversation : <p>Open the assistant from the header. The same scoped conversation and draft follow the selected placement.</p>}
      </Stack>
  </WorkspaceRegions>;
}
