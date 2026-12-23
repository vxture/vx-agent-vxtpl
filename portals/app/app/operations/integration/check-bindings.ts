import type { IntegrationDomain } from "@vxturestudio/app-framework/contracts";
import { productGateHref, productRoutes } from "../../framework/product-experience";
import type { Probe } from "../../platform-demo/types";

export const workforceIntegrationChecks = ["c1.registration", "workforce.access", "workforce.members"] as const;
export type WorkforceIntegrationCheck = (typeof workforceIntegrationChecks)[number];

export function isWorkforceIntegrationCheck(id: string): id is WorkforceIntegrationCheck {
  return workforceIntegrationChecks.some(check => check === id);
}

const customerReads = new Set([
  "c1.session", "c1.exchange", "c2.entitlements", "c3.provisioning", "atlas.catalog", "runos.manifest",
]);

const customerProbes = new Map<string, Probe>([
  ["c3.report", "c3-replay"],
  ["atlas.chat", "atlas-inference"],
  ["atlas.model", "atlas-model-inference"],
  ["runos.execution", "runos-invoke"],
]);

export function offlineIntegrationCheck(id: string) {
  if (customerProbes.has(id)) return { state: "not_checked", detail: "explicit_verification_required" } as const;
  if (customerReads.has(id)) return { state: "not_configured", detail: "customer_identity_binding_required" } as const;
  return { state: "not_checked", detail: "verification_planned" } as const;
}

export function customerVerificationHref(check?: string, domain?: IntegrationDomain): string | undefined {
  if (check !== undefined) {
    const probe = customerProbes.get(check);
    return probe && productGateHref(`${productRoutes.platformCheck}#probe-${probe}`);
  }
  if (!domain || domain === "operations" || domain === "sharing") return undefined;
  return productGateHref(`${productRoutes.platformCheck}#platform-checks`);
}
