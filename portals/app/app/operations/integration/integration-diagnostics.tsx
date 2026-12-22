"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DIAGNOSTIC_WORKBENCH, type DiagnosticWorkbench, type IntegrationDomain, type OperationsDiagnosticsSnapshot } from "@vxturestudio/app-framework/contracts";
import { DiagnosticsClientError } from "@vxturestudio/app-framework/client";
import { OperationsDiagnosticsPage, type OperationsDiagnosticsAdapter } from "@vxturestudio/app-framework/pages/react";
import { Banner, Button, ButtonLink, Stack, ViewHeader } from "../../ds";
import { productGateHref, productRoutes } from "../../framework/product-experience";
import { customerVerificationHref, isWorkforceIntegrationCheck } from "./check-bindings";
import { OperationsObservationError, readOperationsObservations } from "../operations-observations";

export function IntegrationDiagnostics({ domain, view = "integration", workbench, checkId }: {
  domain?: IntegrationDomain;
  view?: "integration" | "verification";
  workbench?: DiagnosticWorkbench;
  checkId?: string;
}) {
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const adapter = useMemo<OperationsDiagnosticsAdapter>(() => {
    let scopeKey: string | undefined;

    async function read(signal: AbortSignal, check?: string): Promise<OperationsDiagnosticsSnapshot> {
      let snapshot: OperationsDiagnosticsSnapshot;
      try {
        snapshot = await readOperationsObservations(signal, check);
      } catch (error) {
        if (signal.aborted && signal.reason?.name !== "TimeoutError") throw error;
        scopeKey = undefined;
        setFailure(error instanceof OperationsObservationError && !signal.aborted ? error.message : "暂时无法读取运营接入状态，请重新预检。");
        throw new DiagnosticsClientError("stale");
      }
      if (scopeKey && scopeKey !== snapshot.scopeKey) {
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
    const check = target.searchParams.get("check");
    const workbench = target.searchParams.get("workbench");
    if (check && Object.hasOwn(DIAGNOSTIC_WORKBENCH, check) && DIAGNOSTIC_WORKBENCH[check] === workbench) {
      router.push(`/operations/integration/verification?${new URLSearchParams({ check, workbench })}`);
    }
  }

  const preflight = view === "verification" ? customerVerificationHref(checkId) : customerVerificationHref(undefined, domain);
  return (
    <Stack gap="md" aria-label="平台接入">
      <Stack gap="sm" align="center" className="flex-row flex-wrap justify-between">
        <ButtonLink href="/operations" variant="ghost" size="sm">返回运营概览</ButtonLink>
        <ButtonLink href={preflight ?? productGateHref(productRoutes.platformCheck)} variant="outline" size="sm">
          {preflight ? "前往客户工作区预检" : "客户工作区验收"}
        </ButtonLink>
      </Stack>
      {view === "verification" && (
        <Banner tone="info" title={preflight ? "请在客户工作区执行验证" : "运营侧执行规划中"}
          description={preflight ? "切换至独立客户会话后，使用登记的工作空间执行并获取回执。" : "保留验证要求及当前状态，等待对应授权和执行接口接入。"} />
      )}
      {view === "integration" && preflight && !failure && (
        <Banner tone="info" title="客户工作区检查使用客户会话"
          description="运营侧只读取产品注册与运营授权。客户会话、权益、开通回执及服务调用在客户工作区核验。" />
      )}
      {failure
        ? <ViewHeader title="平台接入" icon="plugs-connected" description={<span role="alert">{failure}</span>}
          action={<Button onClick={() => setFailure(null)}>重新预检</Button>} />
        : <OperationsDiagnosticsPage view={view} domain={domain} workbench={workbench} checkId={checkId} adapter={adapter} navigate={navigate} />}
    </Stack>
  );
}
