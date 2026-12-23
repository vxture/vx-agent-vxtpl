import { BRAND } from "@vxtpl/shared/brand";
import type { ChatReply } from "./types";

type TurnResult =
  | { state: "pending" | "unknown" }
  | { state: "failed"; message: string }
  | { state: "received"; reply: ChatReply };

export type AssistantTurn = TurnResult & { id: string; prompt: string; skill?: string };

export interface AssistantConversation {
  id: string;
  draft: string;
  turns: AssistantTurn[];
}

export interface AssistantJournal {
  activeId: string;
  conversations: AssistantConversation[];
}

export function journalKey(scope: string) {
  return `${BRAND.productCode}:assistant:${scope}`;
}

export function newConversation(): AssistantConversation {
  return { id: crypto.randomUUID(), draft: "", turns: [] };
}

export function conversationTitle(conversation: AssistantConversation) {
  return conversation.turns[0]?.prompt || conversation.draft.trim() || "\u65b0\u5bf9\u8bdd";
}

export function restoreJournal(raw: string | null): AssistantJournal {
  if (raw !== null) {
    const journal = JSON.parse(raw) as AssistantJournal;
    if (!Array.isArray(journal?.conversations) || !journal.conversations.some(item => item.id === journal.activeId)) {
      throw new Error("Invalid assistant journal");
    }
    return {
      ...journal,
      conversations: journal.conversations.map(conversation => ({
        ...conversation,
        turns: conversation.turns.map(turn => turn.state === "pending" ? { ...turn, state: "unknown" } : turn),
      })),
    };
  }
  const first = newConversation();
  return { activeId: first.id, conversations: [first] };
}
