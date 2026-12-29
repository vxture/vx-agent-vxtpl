import { operationsPaths } from "../catalog";
import { headers } from "next/headers";
import { BRAND } from "@vxtpl/shared/brand";
import { INTEGRATION_DOMAINS } from "@vxturestudio/app-framework/contracts";
import { readWorkforceEntryGate } from "../entry-access";
import { OperationsEntry } from "../operations-entry";
import { IntegrationDiagnostics } from "./integration-diagnostics";
import "@vxturestudio/app-framework/styles/gates.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: `ADMIN · 平台接入 · ${BRAND.displayName}`,
  icons: { icon: "/favicon-operations.ico" },
};

export default async function OperationsIntegrationPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [head, params] = await Promise.all([headers(), searchParams]);
  const domain = INTEGRATION_DOMAINS.find(item => item.id !== "sharing" && item.id === params.domain)?.id;
  const gate = await readWorkforceEntryGate(head.get("cookie"));
  const destination = domain ? `${operationsPaths.integration}?domain=${domain}` : operationsPaths.integration;
  return <OperationsEntry gate={gate} destination={destination}>
    {gate === null && <IntegrationDiagnostics domain={domain} />}
  </OperationsEntry>;
}
