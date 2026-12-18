"use client";
import { useCallback, useSyncExternalStore } from "react";
import type { AgentScope } from "./agent-interaction-model";
import type { AgentSessionStore } from "./agent-session";

export function useAgentSession(store: AgentSessionStore, scope: AgentScope, conversation: string) {
  const { actorId, workspaceId, contextVersion } = scope;
  const read = useCallback(() => store.read({ actorId, workspaceId, contextVersion }, conversation),
    [store, actorId, workspaceId, contextVersion, conversation]);
  return useSyncExternalStore(store.subscribe, read, read);
}
