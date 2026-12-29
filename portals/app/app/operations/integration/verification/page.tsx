import { operationsPaths } from "../../catalog";
import { headers } from "next/headers";
import { BRAND } from "@vxtpl/shared/brand";
import { DIAGNOSTIC_WORKBENCH } from "@vxturestudio/app-framework/contracts";
import { readWorkforceEntryGate } from "../../entry-access";
import { OperationsEntry } from "../../operations-entry";
import { IntegrationDiagnostics } from "../integration-diagnostics";

export const dynamic = "force-dynamic";
export const metadata = {
  title: `ADMIN · 接入验证 · ${BRAND.displayName}`,
  icons: { icon: "/favicon-operations.ico" },
};

export default async function OperationsVerificationPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [head, params] = await Promise.all([headers(), searchParams]);
  const checkId = typeof params.check === "string" && Object.hasOwn(DIAGNOSTIC_WORKBENCH, params.check)
    ? params.check : "c3.report";
  const workbench = DIAGNOSTIC_WORKBENCH[checkId] ?? "metering";
  const gate = await readWorkforceEntryGate(head.get("cookie"));
  const destination = `${operationsPaths.verification}?${new URLSearchParams({ workbench, check: checkId })}`;
  return <OperationsEntry gate={gate} destination={destination}>
    {gate === null && <IntegrationDiagnostics view="verification" workbench={workbench} checkId={checkId} />}
  </OperationsEntry>;
}
