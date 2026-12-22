"use client";

import { useEffect, useState } from "react";
import type { CustomerGateState } from "@vxturestudio/app-framework/gates";
import { GatePage, type GatePageProps } from "@vxturestudio/app-framework/gates/react";
import { subscribeUrl } from "../entitlement/deeplink";
import { customerGateState } from "./customer-gate-state";
import { gateLoginHref, type GateFailure } from "./destination";
import type { AccessState } from "./types";
import type { usePublicEntryChrome } from "./public-entry-chrome";

const ACCESS_DEADLINE_MS = 8000;
const CONSOLE = (process.env.NEXT_PUBLIC_CONSOLE_URL ?? "https://console.vxture.com").replace(/\/$/, "");

type CheckResult =
  | { kind: "resolved"; state: CustomerGateState | null }
  | { kind: "failed"; state: "connection" | "offline" | "limited"; retryAt?: number };

let pending: Promise<CheckResult> | undefined;

/** Coalesce concurrent gate reads and give every explicit retry a fresh check. */
function checkAccess(): Promise<CheckResult> {
  pending ??= (async (): Promise<CheckResult> => {
    if (!navigator.onLine) return { kind: "failed", state: "offline" };
    try {
      const response = await fetch("/api/access", {
        cache: "no-store",
        signal: AbortSignal.timeout(ACCESS_DEADLINE_MS),
      });
      if (response.status === 429) {
        const retry = response.headers.get("retry-after");
        const seconds = retry !== null && /^\d+$/.test(retry) ? Number(retry) : 5;
        return { kind: "failed", state: "limited", retryAt: Date.now() + Math.max(1, Math.min(seconds, 120)) * 1000 };
      }
      const state = await response.json() as AccessState;
      if (response.ok || (response.status === 503 && state.status === "unavailable")) {
        return { kind: "resolved", state: customerGateState(state) };
      }
    } catch {
      if (!navigator.onLine) return { kind: "failed", state: "offline" };
    }
    return { kind: "failed", state: "connection" };
  })().finally(() => { pending = undefined; });
  return pending;
}

export function ProductGate({ chrome, destination, failure, positioning }: {
  chrome: ReturnType<typeof usePublicEntryChrome>;
  destination: string;
  failure?: GateFailure;
  positioning: string;
}) {
  const [attempt, setAttempt] = useState(failure ? 0 : 1);
  const [result, setResult] = useState<CheckResult>();
  const [rateWait, setRateWait] = useState(false);
  const checking = attempt > 0 && !result;

  useEffect(() => {
    if (!attempt) return;
    let current = true;
    void checkAccess().then((next) => {
      if (!current) return;
      if (next.state === null) {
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

  function recheck() {
    if (checking || rateWait) return;
    setResult(undefined);
    setAttempt((count) => count + 1);
  }

  const state = result?.state ?? (!attempt ? failure : undefined) ?? "checking";
  const routes: GatePageProps["routes"] = {
    signin: gateLoginHref(destination),
    workspace: CONSOLE,
    ...(state === "subscription" ? { activate: subscribeUrl() } : {}),
    ...(state === "renew" ? { subscription: subscribeUrl() } : {}),
  };

  return <GatePage {...chrome}
    selection={{ plane: "customer", state }}
    positioning={positioning}
    descriptionSecondary="Your work, connected"
    routes={routes}
    onRecheck={recheck}
    pending={rateWait}
  />;
}
