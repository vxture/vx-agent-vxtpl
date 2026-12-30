"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import { useSessionRevocation } from "./auth/session-events-client";
import { createSessionRefresh } from "./auth/session-refresh";
import type { DisplayIdentity } from "./auth/lib/display";

export type ProductSessionState = { authenticated: boolean; user?: DisplayIdentity; shellSnapshot?: SessionSnapshot };
const SessionContext = createContext<ProductSessionState | null>(null);

export function useProductSession() {
  return useContext(SessionContext);
}

export function useProductSessionSnapshot(revision = 0, initialSession?: ProductSessionState) {
  const [session, setSession] = useState<{ revision: number; value: ProductSessionState | null }>();
  const [refresh] = useState(createSessionRefresh);
  const value = session?.revision === revision ? session.value : revision === 0 ? initialSession ?? null : null;
  useSessionRevocation(value?.authenticated === true, () => {
    refresh.cancel();
    setSession({ revision, value: { authenticated: false } });
  });

  useEffect(() => {
    const retainInitial = initialSession && revision === 0;
    const update = (next: ProductSessionState | null) => {
      if (next || !retainInitial) setSession({ revision, value: next });
    };
    const endpoint = initialSession ? "/auth/session?view=shell" : "/auth/session";
    void refresh.read(async signal => {
      const response = await fetch(endpoint, { cache: "no-store", signal });
      return response.ok ? await response.json() as ProductSessionState : null;
    }, update, () => update(null));
    return refresh.cancel;
  }, [initialSession, refresh, revision]);

  return value;
}

export function ProductSession({ children, revision, initialSession }: {
  children: ReactNode;
  revision?: number;
  initialSession?: ProductSessionState;
}) {
  const state = useProductSessionSnapshot(revision, initialSession);
  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}
