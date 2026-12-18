import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { permittedAgentHref } from "./agent-content-model";
import { AgentMessage } from "./agent-message";
import { AgentActionConfirmation, type AgentConfirmationProps } from "./agent-confirmation";
import { AgentArtifactReference, AgentContextSummary, AgentRecovery } from "./agent-resources";
const scope = { actorId: "actor", workspaceId: "space", contextVersion: "1" };
const labels = { draft: "Draft", processing: "Processing", ready: "Ready", partial: "Partial", unavailable: "Unavailable", open: "Open", preview: "Preview" };
test("content URLs reject active schemes, protocol-relative, credentials and ambiguous paths", () => {
  for (const value of ["javascript:alert(1)", "data:text/html,x", "//outside.test", "/\\outside.test", "https://user:pass@outside.test", " /safe", "/a\nb", "file:///private", "https://outside.test/a b"])
    assert.equal(permittedAgentHref(value), undefined, value);
  assert.equal(permittedAgentHref("/artifacts/a?version=2"), "/artifacts/a?version=2");
  assert.equal(permittedAgentHref("https://example.com/a"), "https://example.com/a");
});
test("message renders text safely and separates source actions", () => {
  const html = render(createElement(AgentMessage, { role: "tool", speaker: "Tool", body: "<script>alert(1)</script>", unavailableLabel: "Unavailable",
    evidence: [{ id: "e", title: "Evidence", version: "v1", href: "javascript:alert(1)" }] }));
  assert.match(html, /&lt;script&gt;/); assert.doesNotMatch(html, /<script|href=/);
  assert.match(html, /data-message-role="tool"/); assert.match(html, /Evidence \(Unavailable\)/);
});
test("old scope metadata and artifact URLs never render", () => {
  const activeScope = { ...scope, contextVersion: "2" };
  const artifact = render(createElement(AgentArtifactReference, { artifact: { id: "a", scope, state: "ready", title: "private title", version: "secret version", sourceId: "private source", href: "/secret" }, activeScope, description: "private description", labels }));
  assert.doesNotMatch(artifact, /private|secret|href=/); assert.match(artifact, /Unavailable/);
  const context = render(createElement(AgentContextSummary, { scope, activeScope, state: "current", title: "private", scopeLabel: "private space", resources: [{ id: "e", title: "private", version: "1", href: "/secret" }], labels: { current: "Current", changed: "Changed", stale: "Stale", unavailable: "Unavailable" }, notice: "private" }));
  assert.doesNotMatch(context, /private|secret/); assert.match(context, /Changed/);
});
test("invalid ready URL has no action; draft preview retains draft state", () => {
  const base = { id: "a", scope, title: "Report", version: "1", sourceId: "s" };
  const invalid = render(createElement(AgentArtifactReference, { artifact: { ...base, state: "ready", href: "javascript:x" }, activeScope: scope, description: "Report", labels }));
  assert.match(invalid, /data-artifact-state="unavailable"/); assert.doesNotMatch(invalid, /href=/);
  const draft = render(createElement(AgentArtifactReference, { artifact: { ...base, state: "draft", previewHref: "/preview" }, activeScope: scope, description: "Report", labels }));
  assert.match(draft, /data-artifact-state="draft"/); assert.match(draft, /Preview/);
});
test("confirmation is bound to context and expiry; approval never claims execution", () => {
  const binding = { scope, operationId: "op", operationVersion: "1", expiresAt: Date.now() + 60000 };
  const props: AgentConfirmationProps = { binding, current: binding, state: "pending", now: Date.now(), title: "Approve", impact: "Writes one record", notice: "Approval does not mean execution", labels: { pending: "Pending", submitting: "Submitting", approved: "Approved", rejected: "Rejected", expired: "Expired", approve: "Allow", reject: "Deny", failed: "Request failed" }, onDecision: () => assert.fail("render must not decide") };
  const expired = render(createElement(AgentActionConfirmation, { ...props, current: { ...binding, operationVersion: "2" } }));
  assert.match(expired, /data-decision-state="expired"/); assert.doesNotMatch(expired, /<button/);
  const approved = render(createElement(AgentActionConfirmation, { ...props, state: "approved" }));
  assert.match(approved, /does not mean execution/); assert.doesNotMatch(approved, /<button/);
});
test("recovery requires user action and exposes pending control", () => {
  const html = render(createElement(AgentRecovery, { reason: "connection", title: "Disconnected", description: "Read original status before deciding", actionLabel: "Refresh status", failureLabel: "Read failed", pending: true, onRecover: () => assert.fail("never replay during render") }));
  assert.match(html, /disabled=""/); assert.match(html, /role="status"/);
});
