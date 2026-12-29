"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import { useSessionRevocation } from "./auth/session-events-client";
import { createSessionRefresh } from "./auth/session-refresh";
import type { DisplayIdentity } from "./auth/lib/display";

type ProductSessionState = { authenticated: boolean; user?: DisplayIdentity; shellSnapshot?: SessionSnapshot };
const SessionContext = createContext<ProductSessionState | null>(null);

export function useProductSession() {
  return useContext(SessionContext);
}

export function useProductSessionSnapshot(revision = 0) {
  const [session, setSession] = useState<{ revision: number; value: ProductSessionState | null }>();
  const [refresh] = useState(createSessionRefresh);
  useSessionRevocation(session?.value?.authenticated === true, () => {
    refresh.cancel();
    setSession({ revision, value: { authenticated: false } });
  });

  useEffect(() => {
    void refresh.read(async signal => {
      const response = await fetch("/auth/session", { cache: "no-store", signal });
      return response.ok ? await response.json() as ProductSessionState : null;
    }, value => setSession({ revision, value }), () => setSession({ revision, value: null }));
    return refresh.cancel;
  }, [refresh, revision]);

  return session?.revision === revision ? session.value : null;
}

export function ProductSession({ children, revision }: { children: ReactNode; revision?: number }) {
  const state = useProductSessionSnapshot(revision);
  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}
