"use client";

import {
  diagnosticExplanation, type ProductRuntimeSnapshot,
} from "@vxturestudio/app-framework/contracts";
import { ProductRuntimePage } from "@vxturestudio/app-framework/pages/react";
import { ButtonLink } from "../ds";
import { operationsPaths } from "./catalog";
import { readOperationsObservations } from "./operations-observations";

const notConfigured = { state: "not_configured", observedAt: null, data: null } as const;
const observedDependencies = [
  { id: "c1.registration", label: "Accounts 登录接入" },
  { id: "workforce.access", label: "运营身份与准入" },
  { id: "workforce.members", label: "运营成员目录" },
];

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

export function OperationsRuntime() {
  return <ProductRuntimePage adapter={runtime}
    tools={<ButtonLink href={operationsPaths.integration} variant="outline">查看平台接入</ButtonLink>} />;
}
