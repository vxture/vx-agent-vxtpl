import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  acceptAgentRunReceipt, agentDraftKey, getAgentRunDisplayState,
  isAgentConfirmationCurrent, AGENT_INTERACTION_STATES, type AgentRunReceipt, type AgentScope,
} from "./agent-interaction-model";

const scope: AgentScope = { actorId: "actor-a", workspaceId: "space-a", contextVersion: "1" };

test("code states match the design contract and the exported Figma variants", () => {
  const contract = JSON.parse(readFileSync(new URL("../../../../docs/30-design/41-agent-framework.contract.json", import.meta.url), "utf8"));
  const snapshot = JSON.parse(readFileSync(new URL("../../../../docs/30-design/42-agent-figma.snapshot.json", import.meta.url), "utf8"));
  assert.equal(contract.figma.fileKey, snapshot.fileKey);
  assert.equal(contract.components.length, Object.keys(AGENT_INTERACTION_STATES).length);
  for (const [name, states] of Object.entries(AGENT_INTERACTION_STATES)) {
    const designed = contract.components.find((c: { name: string }) => c.name === name);
    const exported = snapshot.components.find((c: { name: string }) => c.name === name);
    assert.ok(designed, `Missing contract: ${name}`);
    assert.ok(exported, `Missing Figma snapshot: ${name}`);
    assert.equal(designed.nodeId, exported.nodeId);
    assert.deepEqual([...states].sort(), [...designed.states].sort(), name);
    assert.deepEqual([...states].sort(), [...exported.states].sort(), name);
  }
});
const receipt = (overrides: Partial<AgentRunReceipt> = {}): AgentRunReceipt => ({
  scope, runId: "run-a", revision: 1, state: "running", title: "Inspect resources",
  detail: "Checking sources", ...overrides,
});

test("late responses from another actor, workspace, or context are rejected", () => {
  for (const field of ["actorId", "workspaceId", "contextVersion"] as const) {
    assert.deepEqual(acceptAgentRunReceipt(scope, "run-a", undefined,
      receipt({ scope: { ...scope, [field]: "other" } })), { accepted: false, reason: "scope" });
  }
  assert.deepEqual(acceptAgentRunReceipt(scope, "run-b", undefined, receipt()),
    { accepted: false, reason: "run" });
});

test("duplicate, stale, fractional and invalid revisions cannot overwrite a run", () => {
  for (const revision of [0, 1, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.deepEqual(acceptAgentRunReceipt(scope, "run-a", receipt(), receipt({ revision })),
      { accepted: false, reason: "revision" });
  }
});

test("every terminal claim needs receipt evidence; missing receipt stays unknown", () => {
  for (const state of ["succeeded", "partial", "failed", "cancelled"] as const) {
    assert.deepEqual(acceptAgentRunReceipt(scope, "run-a", undefined, receipt({ state })),
      { accepted: false, reason: "evidence" });
    assert.equal(acceptAgentRunReceipt(scope, "run-a", undefined,
      receipt({ state, evidenceId: "service-receipt-1" })).accepted, true);
  }
  assert.equal(acceptAgentRunReceipt(scope, "run-a", undefined,
    receipt({ state: "outcome-unknown" })).accepted, true);
});

test("cancellation request can resolve as success without claiming rollback", () => {
  const previous = receipt({ state: "cancelling" });
  const incoming = receipt({ revision: 2, state: "succeeded", evidenceId: "result-1" });
  assert.deepEqual(acceptAgentRunReceipt(scope, "run-a", previous, incoming),
    { accepted: true, receipt: incoming });
  assert.deepEqual(acceptAgentRunReceipt(scope, "run-a", incoming, receipt({ revision: 3 })),
    { accepted: false, reason: "terminal" });
});

test("reconnection preserves service revision and never emits an execution action", () => {
  const running = receipt();
  assert.equal(getAgentRunDisplayState(running, "unavailable"), "outcome-unknown");
  assert.equal(getAgentRunDisplayState(running, "connected"), "running");
  assert.equal(running.revision, 1);
  assert.equal(getAgentRunDisplayState(receipt({ state: "succeeded", evidenceId: "r" }),
    "reconnecting"), "succeeded");
});

test("scope changes do not let an unrelated old terminal receipt block new work", () => {
  const old = receipt({ state: "succeeded", evidenceId: "r", revision: 100,
    scope: { ...scope, workspaceId: "old" } });
  assert.equal(acceptAgentRunReceipt(scope, "run-a", old, receipt()).accepted, true);
});

test("confirmation expires at its boundary and binds operation, version, and scope", () => {
  const binding = { scope, operationId: "op-a", operationVersion: "v1", expiresAt: 200 };
  assert.equal(isAgentConfirmationCurrent(binding, binding, 199), true);
  for (const now of [200, 201, NaN, Infinity]) {
    assert.equal(isAgentConfirmationCurrent(binding, binding, now), false);
  }
  for (const current of [
    { ...binding, operationId: "op-b" }, { ...binding, operationVersion: "v2" },
    { ...binding, scope: { ...scope, actorId: "actor-b" } },
    { ...binding, scope: { ...scope, workspaceId: "space-b" } },
    { ...binding, scope: { ...scope, contextVersion: "2" } },
  ]) assert.equal(isAgentConfirmationCurrent(binding, current, 100), false);
});

test("draft identity is collision-free across actor, workspace, context, and conversation", () => {
  const keys = [agentDraftKey(scope, "chat-a"), agentDraftKey(scope, "chat-b"),
    ...(["actorId", "workspaceId", "contextVersion"] as const).map(field =>
      agentDraftKey({ ...scope, [field]: "other" }, "chat-a")),
    agentDraftKey({ ...scope, actorId: "a/b", workspaceId: "c" }, "d"),
    agentDraftKey({ ...scope, actorId: "a", workspaceId: "b/c" }, "d")];
  assert.equal(new Set(keys).size, keys.length);
});
