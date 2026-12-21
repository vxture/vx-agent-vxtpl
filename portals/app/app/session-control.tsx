"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import { useSessionRevocation } from "./auth/session-events-client";
import { gateLoginHref } from "./access/destination";
import { ProductAccountMenu } from "./framework/product-account-menu";
import { displayNameFor, workspaceLabelFor, type DisplayIdentity } from "./auth/lib/display";
import { Popover, PopoverTrigger, ShellPanelContent, ShellScopeButton } from "./ds";

// The nav's sign-in / sign-out control.
//
// Without it the C1 flow is unreachable: /auth/login is a top-level navigation
// with no entry point, and every session-gated surface (chat, /api/entitlement,
// STATUS_PAGE=authed) just reports "not signed in" with no way to act on it.
//
// Sign-out is a POST form, not a link, so it cannot be triggered by a prefetch
// or a crawler following hrefs.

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

export function SessionScope() {
  const state = useContext(SessionContext);
  const organization = state?.user?.activeOrgName?.trim();
  const workspace = workspaceLabelFor(state?.user);
  if (!state?.authenticated || (!organization && !workspace)) return null;

  return (
    <Popover>
      <PopoverTrigger render={
        <ShellScopeButton
          label={<span className="product-scope-label"><span>{organization || workspace}</span>{organization && workspace && <small>{workspace}</small>}</span>}
          ariaLabel={[organization, workspace].filter(Boolean).join(" / ")}
          className="product-scope-trigger"
        />
      } />
      <ShellPanelContent align="start" aria-label="Current organization and workspace">
        <dl className="product-scope-details">
          {organization && <div><dt>Organization</dt><dd>{organization}</dd></div>}
          {workspace && <div><dt>Workspace</dt><dd>{workspace}</dd></div>}
        </dl>
      </ShellPanelContent>
    </Popover>
  );
}

export function SessionControl() {
  const state = useContext(SessionContext);
  const pathname = usePathname();
  const [returnTo, setReturnTo] = useState("/");
  useEffect(() => {
    setReturnTo(window.location.pathname + window.location.search);
  }, [pathname]);

  const user = state?.authenticated ? state.user : undefined;
  const workspace = workspaceLabelFor(user);
  return (
    <ProductAccountMenu
      user={{
        displayName: state?.authenticated ? displayNameFor(user, "已登录") : "访客",
        avatarSrc: user?.picture || undefined,
        meta: workspace || undefined,
      }}
      {...(state?.authenticated ? { signOut: "/auth/logout" } : { signIn: gateLoginHref(returnTo) })}
    />
  );
}
