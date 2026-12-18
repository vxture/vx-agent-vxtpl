"use client";

import * as React from "react";
import Link from "next/link";
import { AgentComposer, type AgentComposerRequest } from "../../../framework/agent-composer";
import { Button } from "../../../ds";
import { ProductHeader } from "../../../framework/product-chrome";
import { ProductContent } from "../../../framework/product-content";
import type { AgentComposerState } from "../../../framework/agent-interaction-model";

/** Local-only interaction fixture. Parent layout rejects deployed stages. */
export default function AgentFrameworkSample() {
  const [workspace, setWorkspace] = React.useState("workspace-a");
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [state, setState] = React.useState<AgentComposerState>("draft");
  const [sent, setSent] = React.useState<AgentComposerRequest[]>([]);
  const [failDispatch, setFailDispatch] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const releases = React.useRef(new Set<() => void>());
  function releaseDispatches() {
    for (const resolve of releases.current) resolve();
    releases.current.clear();
  }
  React.useEffect(() => () => { for (const resolve of releases.current) resolve(); }, []);

  return (
    <div className="product-framework">
      <ProductHeader workspace />
      <ProductContent>
        <h1 className="text-heading-1">Agent interaction verification</h1>
        <p className="text-body">Local interaction fixture. No model or tool execution.</p>
        <p><Link href="/system/frameworks/agent/workspace">Complete workspace composition</Link>{" / "}<Link href="/system/frameworks/agent/live">Authorized service verification</Link></p>
        <div className="flex flex-wrap gap-md">
          <label>Workspace<select aria-label="Workspace" value={workspace} onChange={event => {
            setWorkspace(event.currentTarget.value); setState("draft");
          }}><option value="workspace-a">Workspace A</option><option value="workspace-b">Workspace B</option></select></label>
          <label>Composer state<select aria-label="Composer state" value={state} onChange={event => setState(event.currentTarget.value as AgentComposerState)}>
            {["empty", "draft", "sending", "failed", "blocked"].map(s => <option key={s}>{s}</option>)}
          </select></label>
          <label><input type="checkbox" checked={failDispatch} onChange={event => setFailDispatch(event.currentTarget.checked)} />Reject dispatch</label>
          <Button type="button" onClick={releaseDispatches} disabled={!pending}>Release dispatch</Button>
        </div>
        <AgentComposer scope={{ actorId: "local-verifier", workspaceId: workspace, contextVersion: "1" }}
          conversationId="verification" value={drafts[workspace] ?? ""} state={state}
          labels={{ input: "Agent message", placeholder: "Write a message", send: "Send", retry: "Send again",
            stop: "Stop generation", sending: "Generating", blocked: "Unavailable; draft kept",
            failed: "Previous send failed; draft kept", dispatchFailed: "Dispatch failed; draft kept",
            keyboardHint: "Enter sends; Shift+Enter inserts a line." }}
          context={workspace} scopeHint="Only selected authorized resources."
          onValueChange={value => setDrafts(previous => ({ ...previous, [workspace]: value }))}
          onSend={async request => {
            if (failDispatch) throw new Error("Local fixture rejection");
            setSent(previous => [...previous, request]);
            setPending(true);
            await new Promise<void>(resolve => { releases.current.add(resolve); });
            setPending(releases.current.size > 0);
          }}
          onStop={() => setState("draft")} />
        <output aria-label="Dispatch count">{sent.length}</output>
        <pre aria-label="Last dispatched request">{JSON.stringify(sent.at(-1) ?? null, null, 2)}</pre>
      </ProductContent>
    </div>
  );
}
