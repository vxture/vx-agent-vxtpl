import { operationsPaths } from "../../catalog";
import { headers } from "next/headers";
import { BRAND } from "@vxtpl/shared/brand";
import { readWorkforceEntryGate } from "../../entry-access";
import { OperationsEntry } from "../../operations-entry";
import { AcceptanceSamplePanel } from "./sample-panel";

export const dynamic = "force-dynamic";
export const metadata = {
  title: `ADMIN · 接入样本验收 · ${BRAND.displayName}`,
  icons: { icon: "/favicon-operations.ico" },
};

export default async function OperationsSamplePage() {
  const gate = await readWorkforceEntryGate((await headers()).get("cookie"));
  return <OperationsEntry gate={gate} destination={operationsPaths.sample}>
    {gate === null && <AcceptanceSamplePanel />}
  </OperationsEntry>;
}
