import type { AgentConversationConfig } from "./agent-conversation";

/** Copy-product configuration supplies labels; identity and service access stay in adapters. */
export const agentConversationDefaults: AgentConversationConfig = {
  title: "Agent conversation", empty: "Start with a question about the selected context.",
  speakers: { user: "You", assistant: "Assistant", tool: "Tool receipt", system: "System" }, unavailable: "Unavailable",
  composer: { input: "Agent message", placeholder: "Write a message", send: "Send", retry: "Send again", stop: "Stop generation",
    sending: "Waiting for reply; service cancellation is unavailable", blocked: "Refresh authorized access to continue; draft kept",
    failed: "Unable to read reply; draft kept", dispatchFailed: "Request did not complete; review status before sending again",
    keyboardHint: "Enter sends; Shift+Enter inserts a line." },
};
export const agentAssemblyExamples = {
  workspace: { title: "Workspace review", resources: "Workspace resources", context: "Selected documents", conversation: { ...agentConversationDefaults, title: "Workspace assistant" } },
  records: { title: "Record review", resources: "Record queue", context: "Selected record", conversation: { ...agentConversationDefaults, title: "Review assistant", empty: "Ask about the selected record and its evidence." } },
} as const;
