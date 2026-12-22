"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import { useSessionRevocation } from "./auth/session-events-client";
import type { DisplayIdentity } from "./auth/lib/display";

type ProductSessionState = { authenticated: boolean; user?: DisplayIdentity; shellSnapshot?: SessionSnapshot };
const SessionContext = createContext<ProductSessionState | null>(null);

export function useProductSession() {
  return useContext(SessionContext);
}

export function ProductSession({ children, revision }: { children: ReactNode; revision?: number }) {
  const [state, setState] = useState<ProductSessionState | null>(null);
  useSessionRevocation(state?.authenticated === true, () => setState({ authenticated: false }));
  useEffect(() => {
    const controller = new AbortController();
    fetch("/auth/session", { cache: "no-store", signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<ProductSessionState> : null)
      .then((next) => { if (!controller.signal.aborted) setState(next); })
      .catch(() => {
        if (!controller.signal.aborted) setState(null);
      });
    return () => controller.abort();
  }, [revision]);
  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}
