"use client";

import { operationsPaths } from "../catalog";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DIAGNOSTIC_WORKBENCH, type DiagnosticWorkbench, type IntegrationDomain, type OperationsDiagnosticsSnapshot } from "@vxturestudio/app-framework/contracts";
import { DiagnosticsClientError } from "@vxturestudio/app-framework/client";
import { OperationsDiagnosticsPage, type OperationsDiagnosticsAdapter } from "@vxturestudio/app-framework/pages/react";
import { Banner, Button, Stack, ViewHeader } from "@vxture/design-system";
import { ButtonLink } from "../../ds";
import { operationsSampleHref, isWorkforceIntegrationCheck } from "./check-bindings";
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
      router.push(`${operationsPaths.integration}${target.search}${target.hash}`);
      return;
    }
    if (target.pathname !== "/integration/verification") return;
    const check = target.searchParams.get("check");
    const workbench = target.searchParams.get("workbench");
    if (check && Object.hasOwn(DIAGNOSTIC_WORKBENCH, check) && DIAGNOSTIC_WORKBENCH[check] === workbench) {
      router.push(`${operationsPaths.verification}?${new URLSearchParams({ check, workbench })}`);
    }
  }

  const preflight = view === "verification" ? operationsSampleHref(checkId) : operationsSampleHref(undefined, domain);
  return (
    <Stack gap="md" aria-label="平台接入">
      <Stack gap="sm" align="center" className="flex-row flex-wrap justify-between">
        <ButtonLink href={operationsPaths.home} variant="ghost" size="sm">返回运营概览</ButtonLink>
        {(preflight || view === "integration") && (
          <ButtonLink href={preflight ?? operationsPaths.sample} variant="outline" size="sm">登记工作区验收</ButtonLink>
        )}
      </Stack>
      {view === "verification" && (
        <Banner tone="info" title={preflight ? "可执行登记样本" : "当前验证项尚未接入"}
          description={preflight ? "进入登记工作区验收，核对固定样本、执行权限及回执。" : "此项缺少对应的执行接口或可信验收数据。"} />
      )}
      {failure
        ? <ViewHeader title="平台接入" icon="plugs-connected" description={<span role="alert">{failure}</span>}
          action={<Button onClick={() => setFailure(null)}>重新预检</Button>} />
        : <OperationsDiagnosticsPage view={view} domain={domain} workbench={workbench} checkId={checkId} adapter={adapter} navigate={navigate} />}
    </Stack>
  );
}
