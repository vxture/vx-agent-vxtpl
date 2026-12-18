"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { SESSION_REVOKED_EVENT } from "../auth/session-events-client";
import { createAgentSessionStore, type AgentSessionStore } from "./agent-session";
const Context = createContext<AgentSessionStore | null>(null);

/** Mount once above route layouts; no browser storage or cross-tab sharing. */
export function AgentSessionProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createAgentSessionStore);
  useEffect(() => {
    const clear = () => store.clear();
    window.addEventListener(SESSION_REVOKED_EVENT, clear);
    window.addEventListener("pagehide", clear);
    return () => { window.removeEventListener(SESSION_REVOKED_EVENT, clear); window.removeEventListener("pagehide", clear); store.clear(); };
  }, [store]);
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function useAgentSessionStore() {
  const store = useContext(Context);
  if (!store) throw new Error("AgentSessionProvider is required");
  return store;
}
