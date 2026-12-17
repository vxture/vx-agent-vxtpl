import { headers } from "next/headers";
import { BRAND } from "@vxtpl/shared/brand";
import { readWorkforceEntryGate } from "./entry-access";
import { OperationsEntry } from "./operations-entry";
import "@vxturestudio/app-framework/styles/gates.css";

export const dynamic = "force-dynamic";
export const metadata = { title: `ADMIN · 产品运营 · ${BRAND.displayName}` };

export default async function OperationsPage() {
  const gate = await readWorkforceEntryGate((await headers()).get("cookie"));
  return <OperationsEntry gate={gate} />;
}
