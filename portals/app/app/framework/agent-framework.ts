/** Public template surface. Import Next/service adapters separately. */
export { AgentComposer, type AgentComposerProps, type AgentComposerRequest } from "./agent-composer";
export { AgentMessage, type AgentMessageProps } from "./agent-message";
export { AgentRunReceipt, type AgentRunReceiptProps, type AgentRunActionEvent } from "./agent-run-receipt";
export { AgentActionConfirmation, type AgentConfirmationProps } from "./agent-confirmation";
export { AgentArtifactReference, AgentContextSummary, AgentRecovery } from "./agent-resources";
export { AgentConversation, type AgentConversationConfig } from "./agent-conversation";
export { createAgentSessionStore, type AgentSessionStore } from "./agent-session";
export { useAgentSession } from "./agent-session-react";
export { WorkspaceRegionsFrame, type WorkspaceRegionsProps, type WorkspaceRegion } from "./workspace-regions-frame";
export { acceptAgentRunReceipt, agentDraftKey, isAgentConfirmationCurrent, sameAgentScope } from "./agent-interaction-model";
export type { AgentScope, AgentRunReceipt as AgentRunReceiptModel, AgentConfirmationBinding, AgentArtifact } from "./agent-interaction-model";
