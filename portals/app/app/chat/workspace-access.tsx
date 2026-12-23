/**
 * Checks chat access and keeps mounted work bound to its verified scope.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Session
 * @author AI-Generated
 * @date 2026-11-25
 */

"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { gateDestination, gateLoginHref } from "../access/destination";
import type { CustomerGateState } from "@vxturestudio/app-framework/gates";
import { GateRecoveryDialog, type GateRecoveryAction } from "@vxturestudio/app-framework/gates/react";
import { usePublicEntryChrome } from "../access/public-entry-chrome";
import { productGateHref, productRoutes } from "../framework/product-experience";
import { useSessionRevocation } from "../auth/session-events-client";
import { ChatRequestError, readChatContext, type ChatContext } from "./client";

export interface WorkspaceAccess {
  context: ChatContext | null;
  blocked: boolean;
  revision: number;
  scopeVersion: number;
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
  const [scopeVersion, setScopeVersion] = useState(0);
  const lastScope = useRef<string | null>(null);
  const active = useRef(false);
  const pending = useRef<Promise<void> | null>(null);
  const eventVersion = useRef(0);
  useSessionRevocation(Boolean(context && context.scopeKey !== "development" && !status), () => {
    eventVersion.current++;
    setStatus("recover");
  });

  const check = useCallback((recovery: boolean) => {
    if (pending.current) return;
    const version = eventVersion.current;
    if (recovery) setStatus("checking");
    pending.current = readChatContext().then((next) => {
      if (!active.current || version !== eventVersion.current) return;
      const changed = lastScope.current !== null && lastScope.current !== next.scopeKey;
      lastScope.current = next.scopeKey;
      setContext(next);
      if (changed) setScopeVersion((value) => value + 1);
      if (recovery) setRevision((value) => value + 1);
      setStatus(!next.productAccess ? "subscription" : changed ? "changed" : null);
    }).catch((error: unknown) => {
      if (!active.current || version !== eventVersion.current) return;
      setStatus(accessStatus(error) ?? (navigator.onLine ? "connection" : "offline"));
    }).finally(() => { pending.current = null; });
  }, []);

  useEffect(() => {
    if (!enabled) return;
    active.current = true;
    check(false);
    return () => { active.current = false; };
  }, [check, enabled]);

  function onAccessFailure(error: unknown, scopeKey: string) {
    if (scopeKey !== lastScope.current) return true;
    if (error instanceof ChatRequestError && error.code === "MODEL_NOT_GRANTED") {
      check(false);
      return false;
    }
    const next = accessStatus(error);
    if (!next) return false;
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
      {children({ context, blocked: !context || status !== null, onAccessFailure, revision, scopeVersion })}
      {status && showRecovery && <GateRecoveryDialog selection={{ plane: "customer", state: status }} actions={actions} locale={locale} onDismiss={onRecoveryDismiss} />}
    </>
  );
}
