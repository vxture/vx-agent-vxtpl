"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { type IntegrationDomain, type OperationsDiagnosticsSnapshot } from "@vxturestudio/app-framework/contracts";
import { DiagnosticsClientError } from "@vxturestudio/app-framework/client";
import { OperationsDiagnosticsPage, type OperationsDiagnosticsAdapter } from "@vxturestudio/app-framework/pages/react";
import { Button, ButtonLink, ViewHeader } from "../../ds";
import { productGateHref, productRoutes } from "../../framework/product-experience";
import type { Probe } from "../../platform-demo/types";

const customerProbes = new Map<string, Probe>([
  ["c3.report", "c3-replay"],
  ["atlas.chat", "atlas-inference"],
  ["atlas.model", "atlas-model-inference"],
  ["runos.execution", "runos-invoke"],
]);

export function IntegrationDiagnostics({ domain }: { domain?: IntegrationDomain }) {
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const adapter = useMemo<OperationsDiagnosticsAdapter>(() => {
    let scopeKey: string | undefined;

    async function read(signal: AbortSignal, check?: string): Promise<OperationsDiagnosticsSnapshot> {
      const endpoint = check ? `/api/operations/integration?check=${encodeURIComponent(check)}` : "/api/operations/integration";
      const response = await fetch(endpoint, { cache: "no-store", signal });
      signal.throwIfAborted();
      if (!response.ok) {
        scopeKey = undefined;
        setFailure(response.status === 403 ? "当前账号没有平台接入读取权限，请核对产品运营授权。"
          : "当前运营授权或接入范围暂不可核验，请重新读取。");
        throw new DiagnosticsClientError("stale");
      }
      const snapshot = await response.json() as OperationsDiagnosticsSnapshot;
      signal.throwIfAborted();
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
    const probe = customerProbes.get(target.searchParams.get("check") ?? "");
    if (probe) router.push(productGateHref(`${productRoutes.platformCheck}#probe-${probe}`));
  }

  if (failure) {
    return <ViewHeader title="平台接入" icon="plugs-connected" description={<span role="alert">{failure}</span>}
      action={<Button onClick={() => setFailure(null)}>重新预检</Button>} />;
  }

  return (
    <section className="flex min-w-0 flex-col gap-md" aria-label="平台接入">
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <ButtonLink href="/operations" variant="ghost" size="sm">返回产品运营</ButtonLink>
        <ButtonLink href={productRoutes.platformCheck} variant="outline" size="sm">客户工作区验收</ButtonLink>
      </div>
      <OperationsDiagnosticsPage view="integration" domain={domain} adapter={adapter} navigate={navigate} />
    </section>
  );
}
