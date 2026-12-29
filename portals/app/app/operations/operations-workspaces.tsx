"use client";

import { useRouter } from "next/navigation";
import {
  diagnosticExplanation, type OperationsOverviewSnapshot, type ProductRuntimeSnapshot,
} from "@vxturestudio/app-framework/contracts";
import { OperationsOverviewPage, ProductRuntimePage } from "@vxturestudio/app-framework/pages/react";
import { ButtonLink } from "../ds";
import { operationsHref, operationsPaths } from "./catalog";
import { readOperationsObservations } from "./operations-observations";

const notConfigured = { state: "not_configured", observedAt: null, data: null } as const;
const observedDependencies = [
  { id: "c1.registration", label: "Accounts 登录接入" },
  { id: "workforce.access", label: "运营身份与准入" },
  { id: "workforce.members", label: "运营成员目录" },
];

const overview = {
  async read(signal: AbortSignal): Promise<OperationsOverviewSnapshot> {
    const snapshot = await readOperationsObservations(signal);
    return {
      schemaVersion: 1, scopeKey: snapshot.scopeKey, generation: snapshot.generation,
      capabilities: notConfigured, content: notConfigured, configuration: notConfigured,
      runtime: notConfigured, audit: notConfigured,
    };
  },
};

const runtime = {
  async read(signal: AbortSignal): Promise<ProductRuntimeSnapshot> {
    const snapshot = await readOperationsObservations(signal);
    const dependencies: ProductRuntimeSnapshot["dependencies"] = observedDependencies.map(({ id, label }) => {
      const observation = snapshot.observations.find(item => item.id === id);
      return {
        id, label,
        detail: observation ? diagnosticExplanation(observation) : "尚无观测数据",
        state: observation?.state === "passed" ? "healthy" : observation?.state === "failed" ? "unavailable" : "unknown",
        observedAt: observation?.observedAt ?? null,
      };
    });
    return {
      scopeKey: snapshot.scopeKey, generation: snapshot.generation, dependencies,
      activity: notConfigured, events: notConfigured,
    };
  },
};

export function OperationsOverview() {
  const router = useRouter();
  return <OperationsOverviewPage adapter={overview} navigate={id => router.push(operationsHref(id))}
    tools={<ButtonLink href={operationsPaths.integration}>查看平台接入</ButtonLink>} />;
}

export function OperationsRuntime() {
  return <ProductRuntimePage adapter={runtime}
    tools={<ButtonLink href={operationsPaths.integration} variant="outline">查看平台接入</ButtonLink>} />;
}
