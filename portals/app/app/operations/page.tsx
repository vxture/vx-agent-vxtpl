import { headers } from "next/headers";
import { BRAND } from "@vxtpl/shared/brand";
import { gateFailure } from "../access/destination";
import { readWorkforceEntryGate } from "./entry-access";
import { OperationsEntry } from "./operations-entry";
import { OperationsOverview } from "./operations-workspaces";
import "@vxturestudio/app-framework/styles/gates.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: `ADMIN · 产品运营 · ${BRAND.displayName}`,
  icons: { icon: "/favicon-operations.ico" },
};

export default async function OperationsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [head, params] = await Promise.all([headers(), searchParams]);
  const gate = await readWorkforceEntryGate(head.get("cookie"));
  return <OperationsEntry gate={gate === "signin" ? gateFailure(params.result) ?? gate : gate}>
    {gate === null && <OperationsOverview />}
  </OperationsEntry>;
}
