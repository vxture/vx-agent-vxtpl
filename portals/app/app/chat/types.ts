// Contracts for chat transport and provider receipts.

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export const CHAT_SCOPE_HEADER = "x-vxtpl-workspace-context";
export const DOCUMENT_CONVERSION_SKILL = "document-conversion";
export const WEB_SEARCH_SKILL = "web-search";

export type ChatTarget =
  | { endpointCode: string; modelCode?: never }
  | { modelCode: string; endpointCode?: never };

export type AtlasModelChoice = { code: string; name: string; provider: string };

export interface ChatOptions {
  target?: ChatTarget;
  /** Legacy Vxtpl callers supplied a route code here. */
  modelCode?: string;
  skillCode?: string;
}

/** What a skill invocation actually did, surfaced so the UI can show it. */
export interface SkillOutcome {
  code: string;
  /** The Runos capability that ran, once resolved from the skill's search terms. */
  capabilityId: string | null;
  status: "ran" | "unavailable" | "failed" | "not-invoked";
  detail: string;
  callId?: string;
  operation?: string;
  version?: string;
  resultKind?: "executed" | "distributed";
  contentDigest?: string;
  sources?: string[];
  errorCode?: string;
  outcomeAcknowledged?: boolean;
}

export interface ChatFailureEvidence {
  taskId?: string;
  skill?: SkillOutcome;
  atlasRequestId?: string;
  atlasErrorCode?: string;
}

export interface ChatReply {
  message: ChatMessage;
  mode: "atlas" | "mock";
  /** The model that SERVED the turn - endpoint fallback can differ from the request. */
  modelCode: string;
  skillCode: string | null;
  skill?: SkillOutcome;
  taskId?: string;
  requestId?: string;
  /**
   * Absent when the upstream reported no usage. Atlas returns zeros in that case
   * while recording nothing, so a zero here would be a claim about consumption
   * rather than the absence of one.
   */
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
  latencyMs?: number;
  finishReason?: string;
}

export const MAX_HISTORY_MESSAGES = 20;
export const MAX_MESSAGE_LENGTH = 500;
