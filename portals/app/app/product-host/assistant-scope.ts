import type { AiScope } from "@vxturestudio/ai-framework/contracts";
import { BRAND } from "@vxtpl/shared/brand";
import { deployStage, isDeployedStage } from "../lib/deploy-stage";
import { localAssistantStorage } from "./local-assistant-storage";

export function assistantConfiguration(persisted: boolean, development: boolean, appOrigin: string) {
  const deployed = isDeployedStage();
  if (!persisted && (deployed || !development)) return { error: "assistant-storage-unavailable" } as const;

  const configuredDeployment = process.env.VXTPL_DEPLOYMENT_ID;
  const configuredGeneration = process.env.CONFIG_GENERATION;
  if (deployed && (!configuredDeployment || !configuredGeneration || !appOrigin)) {
    return { error: "assistant-configuration-unavailable" } as const;
  }

  const local = persisted ? null : localAssistantStorage();
  const deploymentId = local?.deploymentId ?? configuredDeployment ?? deployStage();
  const generation = Number(configuredGeneration ?? "1");
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,159}$/.test(deploymentId) || !Number.isSafeInteger(generation) || generation < 1) {
    return { error: "assistant-configuration-unavailable" } as const;
  }
  return { local, deploymentId, generation };
}

export function assistantScope(config: { deploymentId: string; generation: number }, scopeKey: string): AiScope | null {
  if (!/^[a-zA-Z0-9_-]{1,96}$/.test(scopeKey)) return null;
  return { productId: BRAND.productCode, deploymentId: config.deploymentId, plane: "customer", key: "scope:" + scopeKey, generation: config.generation };
}
