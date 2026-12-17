"use client";

import { useEffect, useRef, useState } from "react";
import {
  ASSISTANT_CONVERSATION_LIMIT, assistantHistory, journalKey, newConversation, restoreJournal,
  type AssistantConversation, type AssistantJournal, type AssistantTurn,
} from "./assistant-journal";
import { ChatRequestError, requestChatTurn } from "./client";

const STORAGE_ERROR = "\u6b64\u6807\u7b7e\u9875\u7684\u5bf9\u8bdd\u8bb0\u5f55\u6682\u65f6\u65e0\u6cd5\u4fdd\u5b58\uff0c\u8bf7\u68c0\u67e5\u6d4f\u89c8\u5668\u5b58\u50a8\u8bbe\u7f6e\u3002";

export function useAssistantConversations(
  scopeKey: string | undefined,
  onAccessFailure: (error: unknown, scopeKey: string) => boolean,
) {
  const [stored, setJournal] = useState<{ key: string; journal: AssistantJournal } | null>(null);
  const [storageError, setStorageError] = useState("");
  const current = useRef<typeof stored>(null);
  const sending = useRef(false);
  const key = scopeKey ? journalKey(scopeKey) : undefined;
  const journal = stored?.key === key ? stored?.journal : undefined;

  useEffect(() => {
    if (!key) return;
    setStorageError("");
    try {
      const restored = restoreJournal(sessionStorage.getItem(key));
      current.current = { key, journal: restored };
      setJournal(current.current);
    } catch {
      setStorageError(STORAGE_ERROR);
    }
  }, [key]);

  function change(update: (value: AssistantJournal) => AssistantJournal, requireStorage = false) {
    if (!key || current.current?.key !== key) return false;
    const next = update(current.current.journal);
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
      setStorageError("");
    } catch {
      setStorageError(STORAGE_ERROR);
      if (requireStorage) return false;
    }
    current.current = { key, journal: next };
    setJournal(current.current);
    return true;
  }

  function update(id: string, patch: (item: AssistantConversation) => AssistantConversation, requireStorage = false) {
    return change(value => ({
      ...value, conversations: value.conversations.map(item => item.id === id ? patch(item) : item),
    }), requireStorage);
  }

  function start() {
    if (sending.current) return;
    const next = newConversation();
    change(value => ({
      activeId: next.id, conversations: [next, ...value.conversations].slice(0, ASSISTANT_CONVERSATION_LIMIT),
    }));
  }

  function select(id: string) {
    if (sending.current) return;
    change(value => ({ ...value, activeId: id }));
  }

  const active = journal?.conversations.find(item => item.id === journal.activeId);

  async function send(prompt: string, endpointCode: string, skill?: string) {
    const value = current.current?.key === key ? current.current?.journal : undefined;
    const conversation = value?.conversations.find(item => item.id === value.activeId);
    if (!conversation || !prompt || !scopeKey || sending.current ||
      conversation.turns.at(-1)?.state === "unknown") return;
    const pending: AssistantTurn = { id: crypto.randomUUID(), prompt, skill, state: "pending" };
    if (!update(conversation.id, item => ({ ...item, draft: prompt, turns: [...item.turns.slice(-19), pending] }), true)) return;
    sending.current = true;
    let result: AssistantTurn;
    try {
      const reply = await requestChatTurn(assistantHistory(conversation.turns, prompt), scopeKey, { target: { endpointCode }, skillCode: skill });
      result = { ...pending, state: "received", reply };
    } catch (error) {
      const blocked = onAccessFailure(error, scopeKey);
      result = error instanceof ChatRequestError && error.status < 500
        ? { ...pending, state: "failed", message: blocked ? "\u5f53\u524d\u8303\u56f4\u65e0\u6cd5\u6267\u884c\u6b64\u8bf7\u6c42\u3002" : error.message }
        : { ...pending, state: "unknown" };
    }
    update(conversation.id, item => ({
      ...item, draft: result.state === "received" ? "" : item.draft,
      turns: item.turns.map(turn => turn.id === pending.id ? result : turn),
    }));
    sending.current = false;
  }

  return {
    active, conversations: journal?.conversations ?? [], storageError, start, select, send,
    setDraft: (draft: string) => {
      if (active && !sending.current) update(active.id, item => ({ ...item, draft }));
    },
  };
}
