"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { gateDestination, gateLoginHref } from "../access/destination";
import type { CustomerGateState } from "@vxturestudio/app-framework/gates";
import { GateRecoveryDialog, type GateRecoveryAction } from "@vxturestudio/app-framework/gates/react";
import { sameScope } from "@vxturestudio/ai-framework/contracts";
import { usePublicEntryChrome } from "../access/public-entry-chrome";
import { productGateHref, productRoutes } from "../framework/product-experience";
import { useSessionRevocation } from "../auth/session-events-client";
import { createSessionRefresh } from "../auth/session-refresh";
import { ChatRequestError, readChatContext, type ChatContext } from "./client";

export interface WorkspaceAccess {
  context: ChatContext | null;
  blocked: boolean;
  checking: boolean;
  revision: number;
  retryContext: () => void;
  onAccessFailure: (error: unknown, scopeKey: string) => boolean;
}

function accessStatus(error: unknown): CustomerGateState | null {
  if (!(error instanceof ChatRequestError)) return null;
  if (error.status === 401) return "recover";
  switch (error.code) {
    case "WORKSPACE_CHANGED":
    case "SESSION_UNAVAILABLE":
    case "WORKSPACE_ACCESS_UNAVAILABLE": return "unavailable";
    case "SESSION_UNCONFIGURED": return "unconfigured";
    case "ACCOUNT_INACTIVE": return "inactive";
    case "WORKSPACE_REQUIRED": return "workspace";
    case "WORKSPACE_ACCESS_REQUIRED": return "subscription";
    case "PRODUCT_SEAT_REQUIRED": return "seat-required";
    default: return null;
  }
}

const recoveryLabels = {
  "zh-CN": { recheck: "重新检查", changed: "在此工作空间继续", signin: "在新标签页登录",
    access: "查看产品权限", back: "返回产品入口", dismiss: "收起小影" },
  "en-US": { recheck: "Check again", changed: "Start in this workspace", signin: "Sign in in a new tab",
    access: "Check product access", back: "Back to product", dismiss: "Close assistant" },
};

export function ChatWorkspaceAccess({ children, enabled = true, showRecovery = true, onRecoveryDismiss }: {
  children: (access: WorkspaceAccess) => ReactNode;
  enabled?: boolean;
  showRecovery?: boolean;
  onRecoveryDismiss?: () => void;
}) {
  const { locale } = usePublicEntryChrome("customer");
  const labels = recoveryLabels[locale];
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const destination = gateDestination(query ? `${pathname}?${query}` : pathname);
  const [context, setContext] = useState<ChatContext | null>(null);
  const [status, setStatus] = useState<CustomerGateState | null>(null);
  const [revision, setRevision] = useState(0);
  const lastScope = useRef<string | null>(null);
  const [refresh] = useState(createSessionRefresh);
  useSessionRevocation(Boolean(enabled && context && context.scopeKey !== "development" && !status), () => {
    if (!enabled) return;
    refresh.cancel();
    setContext(null);
    setStatus("recover");
  });

  const check = useCallback((recovery: boolean, background = false) => {
    if (recovery && !background) {
      refresh.cancel();
      setStatus("checking");
    }
    void refresh.read(readChatContext, next => {
      const changed = lastScope.current !== null && lastScope.current !== next.scopeKey;
      lastScope.current = next.scopeKey;
      setContext(previous => {
        const priorScope = previous?.assistantScope;
        const nextScope = next.assistantScope;
        return priorScope && nextScope && sameScope(priorScope, nextScope)
          ? { ...next, assistantScope: priorScope }
          : next;
      });
      if (recovery || changed) setRevision(value => value + 1);
      setStatus(!next.productAccess ? "subscription" : changed ? "changed" : null);
    }, error => {
      setStatus(accessStatus(error) ?? (navigator.onLine ? "connection" : "offline"));
    });
  }, [refresh]);

  useEffect(() => {
    if (!enabled) return;
    check(false);
    return refresh.cancel;
  }, [check, enabled, refresh]);

  useEffect(() => {
    if (!enabled || !showRecovery || status !== "recover") return;
    const recheckOnReturn = () => {
      if (!document.hidden) check(true, true);
    };
    window.addEventListener("focus", recheckOnReturn);
    return () => window.removeEventListener("focus", recheckOnReturn);
  }, [check, enabled, showRecovery, status]);

  function onAccessFailure(error: unknown, scopeKey: string) {
    if (scopeKey !== context?.scopeKey) return true;
    if (error instanceof ChatRequestError && error.code === "MODEL_NOT_GRANTED") {
      check(false);
      return false;
    }
    const next = accessStatus(error);
    if (!next) return false;
    refresh.cancel();
    setContext(null);
    setStatus(next);
    return true;
  }

  const recheck: GateRecoveryAction = { label: labels.recheck, onClick: () => check(true) };
  const actions: GateRecoveryAction[] = [];
  if (status === "changed") {
    actions.push({ label: labels.changed, onClick: () => setStatus(null) });
  } else if (status === "recover") {
    actions.push({ label: labels.signin, href: gateLoginHref(destination), newTab: true }, recheck);
  } else if (status === "subscription" || status === "workspace") {
    actions.push(recheck, { label: labels.access, href: productGateHref(destination), newTab: true });
  } else if (status && status !== "checking") {
    actions.push(recheck);
  }
  if (onRecoveryDismiss) actions.push({ label: labels.dismiss, onClick: onRecoveryDismiss });
  else if (status && status !== "checking") actions.push({ label: labels.back, href: productRoutes.landing });

  return (
    <>
      {children({
        context, blocked: !context || status !== null, checking: status === "checking" || (!context && status === null),
        retryContext: () => check(false), onAccessFailure, revision,
      })}
      {status && status !== "checking" && showRecovery && <GateRecoveryDialog selection={{ plane: "customer", state: status }} actions={actions} locale={locale} onDismiss={onRecoveryDismiss} />}
    </>
  );
}
