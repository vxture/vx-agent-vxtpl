"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { type IntegrationDomain, type OperationsDiagnosticsSnapshot } from "@vxturestudio/app-framework/contracts";
import { DiagnosticsClientError } from "@vxturestudio/app-framework/client";
import { OperationsDiagnosticsPage, type OperationsDiagnosticsAdapter } from "@vxturestudio/app-framework/pages/react";
import { Banner, Button, ButtonLink, Stack, ViewHeader } from "../../ds";
import { productGateHref, productRoutes } from "../../framework/product-experience";
import { customerVerificationHref, isWorkforceIntegrationCheck } from "./check-bindings";

export function IntegrationDiagnostics({ domain }: { domain?: IntegrationDomain }) {
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const adapter = useMemo<OperationsDiagnosticsAdapter>(() => {
    let scopeKey: string | undefined;

    async function read(signal: AbortSignal, check?: string): Promise<OperationsDiagnosticsSnapshot> {
      const endpoint = check ? `/api/operations/integration?check=${encodeURIComponent(check)}` : "/api/operations/integration";
      let response: Response;
      let snapshot: OperationsDiagnosticsSnapshot | null = null;
      try {
        response = await fetch(endpoint, { cache: "no-store", signal });
        if (response.ok) snapshot = await response.json();
        signal.throwIfAborted();
      } catch (error) {
        if (signal.aborted && signal.reason?.name !== "TimeoutError") throw error;
        scopeKey = undefined;
        setFailure("暂时无法读取运营接入状态，请重新预检。");
        throw new DiagnosticsClientError("stale");
      }
      if (!response.ok) {
        scopeKey = undefined;
        setFailure(response.status === 403 ? "当前账号没有平台接入读取权限，请核对产品运营授权。"
          : response.status === 409 ? "运营会话或授权范围已变化，请重新预检。"
          : "当前运营授权或接入范围暂不可核验，请重新读取。");
        throw new DiagnosticsClientError("stale");
      }
      if (snapshot?.schemaVersion !== 1 || !snapshot.scopeKey || !Number.isSafeInteger(snapshot.generation) ||
          !Array.isArray(snapshot.observations) ||
          (scopeKey && scopeKey !== snapshot.scopeKey)) {
        scopeKey = undefined;
        setFailure("运营会话或授权范围已变化，请重新预检。");
        throw new DiagnosticsClientError("stale");
      }
      scopeKey = snapshot.scopeKey;
      return snapshot;
    }

    return {
      read: signal => read(signal),
      async run(id, requestId, _confirmed, signal) {
        if (!isWorkforceIntegrationCheck(id)) throw new DiagnosticsClientError("not_dispatched");
        const result = (await read(signal, id)).observations.find(item => item.id === id);
        if (!result) throw new DiagnosticsClientError("not_dispatched");
        return { ...result, requestId };
      },
    };
  }, []);

  function navigate(view: string) {
    const target = new URL(view, "https://product.invalid");
    if (target.pathname === "/integration") {
      router.push(`/operations/integration${target.search}${target.hash}`);
      return;
    }
    if (target.pathname !== "/integration/verification") return;
    const href = customerVerificationHref(target.searchParams.get("check") ?? "");
    if (href) router.push(href);
  }

  const preflight = customerVerificationHref(undefined, domain);
  return (
    <Stack gap="md" aria-label="平台接入">
      <Stack gap="sm" align="center" className="flex-row flex-wrap justify-between">
        <ButtonLink href="/operations" variant="ghost" size="sm">返回运营概览</ButtonLink>
        <ButtonLink href={preflight ?? productGateHref(productRoutes.platformCheck)} variant="outline" size="sm">
          {preflight ? "前往客户工作区预检" : "客户工作区验收"}
        </ButtonLink>
      </Stack>
      {preflight && !failure && (
        <Banner tone="info" title="客户工作区检查使用客户会话"
          description="运营侧只读取产品注册与运营授权。客户会话、权益、开通回执及服务调用在客户工作区核验。" />
      )}
      {failure
        ? <ViewHeader title="平台接入" icon="plugs-connected" description={<span role="alert">{failure}</span>}
          action={<Button onClick={() => setFailure(null)}>重新预检</Button>} />
        : <OperationsDiagnosticsPage view="integration" domain={domain} adapter={adapter} navigate={navigate} />}
    </Stack>
  );
}
