/**
 * Router-independent presentation contract for agent workspaces.
 * Adapters authenticate and validate service payloads before calling this module.
 * This module never sends, retries, authorizes, or persists an operation.
 */

export const AGENT_RUN_STATES = [
  "queued", "running", "awaiting-confirmation", "cancelling",
  "succeeded", "partial", "failed", "cancelled", "outcome-unknown",
] as const;
export type AgentRunState = typeof AGENT_RUN_STATES[number];
export const AGENT_INTERACTION_STATES = {
  RunReceipt: AGENT_RUN_STATES,
  Message: ["user", "assistant", "tool", "system"],
  Composer: ["empty", "draft", "sending", "failed", "blocked"],
  ActionConfirmation: ["pending", "submitting", "approved", "rejected", "expired"],
  ArtifactReference: ["draft", "processing", "ready", "partial", "unavailable"],
  ContextSummary: ["current", "changed", "stale"],
} as const;
export type AgentMessageRole = typeof AGENT_INTERACTION_STATES.Message[number];
export type AgentComposerState = typeof AGENT_INTERACTION_STATES.Composer[number];
export type AgentDecisionState = typeof AGENT_INTERACTION_STATES.ActionConfirmation[number];
export type AgentArtifactState = typeof AGENT_INTERACTION_STATES.ArtifactReference[number];
export type AgentContextState = typeof AGENT_INTERACTION_STATES.ContextSummary[number];

/** All fields are opaque identifiers, never labels or credential material. */
export interface AgentScope {
  readonly actorId: string;
  readonly workspaceId: string;
  /** Changes when permissions or selected context invalidate prior responses. */
  readonly contextVersion: string;
}

export interface AgentRunReceipt {
  readonly scope: AgentScope;
  readonly runId: string;
  /** Monotonic service revision; local network events must not increment it. */
  readonly revision: number;
  readonly state: AgentRunState;
  readonly title: string;
  readonly detail: string;
  /** Receipt evidence from the adapter, not a model-generated success sentence. */
  readonly evidenceId?: string;
}

export function sameAgentScope(a: AgentScope, b: AgentScope): boolean {
  return a.actorId === b.actorId && a.workspaceId === b.workspaceId &&
    a.contextVersion === b.contextVersion;
}

export function isTerminalAgentRun(state: AgentRunState): boolean {
  return state === "succeeded" || state === "partial" ||
    state === "failed" || state === "cancelled";
}

export type ReceiptAcceptance =
  | { readonly accepted: true; readonly receipt: AgentRunReceipt }
  | { readonly accepted: false; readonly reason: "scope" | "run" | "revision" | "evidence" | "terminal" };

/** Pure reconciliation, called only with adapter-verified receipts. */
export function acceptAgentRunReceipt(
  activeScope: AgentScope,
  runId: string,
  previous: AgentRunReceipt | undefined,
  incoming: AgentRunReceipt,
): ReceiptAcceptance {
  if (!sameAgentScope(activeScope, incoming.scope)) return { accepted: false, reason: "scope" };
  if (incoming.runId !== runId) return { accepted: false, reason: "run" };
  const prior = previous && sameAgentScope(activeScope, previous.scope) && previous.runId === runId
    ? previous : undefined;
  if (!Number.isSafeInteger(incoming.revision) || incoming.revision < 0 ||
      (prior && incoming.revision <= prior.revision)) {
    return { accepted: false, reason: "revision" };
  }
  if (isTerminalAgentRun(incoming.state) && !incoming.evidenceId?.trim()) {
    return { accepted: false, reason: "evidence" };
  }
  // Retrying completed work creates a new run. A newer event cannot reopen it.
  if (prior && isTerminalAgentRun(prior.state) && incoming.state !== prior.state) {
    return { accepted: false, reason: "terminal" };
  }
  return { accepted: true, receipt: incoming };
}

/** Network uncertainty is separate from the last verified service revision. */
export function getAgentRunDisplayState(
  receipt: AgentRunReceipt,
  connection: "connected" | "reconnecting" | "unavailable",
): AgentRunState {
  return connection !== "connected" && !isTerminalAgentRun(receipt.state)
    ? "outcome-unknown" : receipt.state;
}

export interface AgentConfirmationBinding {
  readonly scope: AgentScope;
  readonly operationId: string;
  readonly operationVersion: string;
  readonly expiresAt: number;
}

/** Presentation eligibility only. The server must independently authorize. */
export function isAgentConfirmationCurrent(
  confirmation: AgentConfirmationBinding,
  current: Pick<AgentConfirmationBinding, "scope" | "operationId" | "operationVersion">,
  now: number,
): boolean {
  return Number.isFinite(now) && Number.isFinite(confirmation.expiresAt) &&
    confirmation.expiresAt > now && sameAgentScope(confirmation.scope, current.scope) &&
    confirmation.operationId === current.operationId &&
    confirmation.operationVersion === current.operationVersion;
}

/** Actions are supplied only after the adapter validates access and URL policy. */
export type AgentArtifact = {
  readonly id: string;
  readonly scope: AgentScope;
  readonly title: string;
  readonly version: string;
  readonly sourceId: string;
} & (
  | { readonly state: "ready" | "partial"; readonly href: string }
  | { readonly state: "draft"; readonly previewHref?: string }
  | { readonly state: "processing" | "unavailable" }
);

/** Structured key avoids collisions and keeps per-scope drafts isolated. */
export function agentDraftKey(scope: AgentScope, conversationId: string): string {
  return JSON.stringify([scope.actorId, scope.workspaceId, scope.contextVersion, conversationId]);
}
