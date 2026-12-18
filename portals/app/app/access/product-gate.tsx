/**
 * Access check and navigation for both public entry presentations.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Component
 * @author AI-Generated
 * @date 2026-11-25
 */

"use client";

import { useEffect, useState } from "react";
import type { WorkspaceEntryMode } from "../auth/lib/workspace-session";
import { entryStatusFor, entryActionsFor, verifiedAccessHref } from "./entry-policy";
import { productGateHref } from "../framework/product-experience";
import { gateLoginHref, type GateFailure } from "./destination";
import { EntryCard, type EntryAction } from "./entry-card";
import type { EntryLocale, EntryStatus } from "./entry-copy";
import { isThrough, type AccessState } from "./types";

const ACCESS_DEADLINE_MS = 8000;


type CheckResult =
  | { kind: "resolved"; state: AccessState }
  | { kind: "failed"; status: "connection" | "offline" | "limited"; retryAt?: number };

let pending: Promise<CheckResult> | undefined;

/* Coalesce concurrent reads and give every explicit retry a fresh check. */
function checkAccess(): Promise<CheckResult> {
  if (!pending) {
    pending = (async (): Promise<CheckResult> => {
      if (!navigator.onLine) return { kind: "failed", status: "offline" };
      try {
        const response = await fetch("/api/access", {
          cache: "no-store",
          signal: AbortSignal.timeout(ACCESS_DEADLINE_MS),
        });
        if (response.status === 429) {
          const retry = response.headers.get("retry-after");
          const seconds = retry !== null && /^\d+$/.test(retry) ? Number(retry) : 5;
          return { kind: "failed", status: "limited", retryAt: Date.now() + Math.max(1, Math.min(seconds, 120)) * 1000 };
        }
        const state = await response.json() as AccessState;
        if (response.ok || (response.status === 503 && state.status === "unavailable")) return { kind: "resolved", state };
      } catch {
        if (!navigator.onLine) return { kind: "failed", status: "offline" };
      }
      return { kind: "failed", status: "connection" };
    })().finally(() => { pending = undefined; });
  }
  return pending;
}

/* Presentation and explicit next actions */
export function ProductGate({ productName, destination, entryMode, failure, locale, landing }: {
  productName: string;
  destination: string;
  entryMode: WorkspaceEntryMode;
  failure?: GateFailure;
  locale: EntryLocale;
  landing: boolean;
}) {
  const canSignIn = entryMode === "signin";
  const [attempt, setAttempt] = useState(!landing && !failure && canSignIn ? 1 : 0);
  const [result, setResult] = useState<CheckResult>();
  const [rateWait, setRateWait] = useState(false);
  const checking = attempt > 0 && !result;

  useEffect(() => {
    if (!attempt) return;
    let current = true;
    void checkAccess().then((next) => {
      if (!current) return;
      if (next.kind === "resolved" && isThrough(next.state)) {
        window.location.replace(destination);
        return;
      }
      setResult(next);
      setRateWait(next.kind === "failed" && next.retryAt !== undefined);
    });
    return () => { current = false; };
  }, [attempt, destination]);

  useEffect(() => {
    if (result?.kind !== "failed" || !result.retryAt) return;
    const timer = window.setTimeout(() => setRateWait(false), Math.max(0, result.retryAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [result]);

  function retry() {
    if (checking || rateWait) return;
    setResult(undefined);
    setAttempt((count) => count + 1);
  }

  const login: EntryAction = { labels: ["\u7ee7\u7eed\u767b\u5f55", "Continue to sign in"], href: gateLoginHref(destination) };
  const recheck: EntryAction = { labels: ["\u91cd\u65b0\u68c0\u67e5", "Check again"], onClick: retry, disabled: rateWait };
  let status: EntryStatus = "checking";
  let actions: EntryAction[] = canSignIn ? [login] : [];

  if (!attempt && entryMode === "unconfigured") {
    status = "unconfigured";
  } else if (!attempt && failure) {
    status = failure;
    actions = failure === "unavailable" || !canSignIn ? [recheck] : [login];
  } else if (result?.kind === "failed") {
    status = result.status;
    actions = canSignIn ? [recheck, login] : [recheck];
  } else if (result?.kind === "resolved") {
    const state = result.state;
    status = entryStatusFor(state);
    actions = state.status === "anonymous" ? [login]
      : entryActionsFor(status, recheck, verifiedAccessHref(state) ?? productGateHref(destination));
  }

  const zh = locale === "zh-CN";
  return (
    <main className="vx-gate" lang={locale}>
      <div className="vx-entry-shell-content">
        <p className="vx-entry-positioning">{zh ? "\u7edf\u4e00\u5de5\u4f5c\u7a7a\u95f4" : "Unified workspace"}</p>
        {landing && !attempt ? (
          <EntryCard productName={productName} status="signin" locale={locale}
            copy={[productName, "从这里开始工作，继续对话。", productName, "Start work or continue a conversation."]}
            actions={[canSignIn ? { labels: ["进入工作空间", "Open workspace"], onClick: retry }
              : { labels: entryMode === "preview" ? ["进入本地预览", "Open local preview"] : ["查看访问状态", "Check access status"], href: entryMode === "preview" ? destination : productGateHref(destination) }]} />
        ) : <EntryCard productName={productName} status={status} locale={locale} actions={actions} identity={result?.kind === "resolved" && result.state.status === "authenticated" ? result.state.user : undefined} />}
        <div className="vx-entry-description">
          <p>{zh ? "\u5728\u540c\u4e00\u5904\u7ee7\u7eed\u624b\u4e0a\u7684\u5de5\u4f5c" : "Bring your work together in one place"}</p>
          <p>{zh ? "Your work, connected" : "A Vxture product"}</p>
        </div>
      </div>
    </main>
  );
}
