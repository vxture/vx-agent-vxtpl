import { headers } from "next/headers";
import { BRAND } from "@vxtpl/shared/brand";
import { operationsHref } from "../catalog";
import { readWorkforceEntryGate } from "../entry-access";
import { OperationsEntry } from "../operations-entry";
import { OperationsHelp } from "./help-view";

export const dynamic = "force-dynamic";
export const metadata = {
  title: `ADMIN \u00b7 \u8fd0\u8425\u5e2e\u52a9 \u00b7 ${BRAND.displayName}`,
  icons: { icon: "/favicon-operations.ico" },
};

export default async function OperationsHelpPage() {
  const gate = await readWorkforceEntryGate((await headers()).get("cookie"));
  return <OperationsEntry gate={gate} destination={operationsHref("help")}>
    {gate === null && <OperationsHelp />}
  </OperationsEntry>;
}
