import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { BRAND } from "@vxtpl/shared/brand";
import { ButtonLink, StatusBadge, ViewHeader } from "../../ds";
import { SettingsPageTemplate } from "../../framework/page-templates";
import { productPlanes, productRegistrations } from "../../product-host/runtime";
import { operationsHref, operationsSections } from "../catalog";
import { readWorkforceEntryGate } from "../entry-access";
import { OperationsEntry } from "../operations-entry";
import { OperationsMembers } from "../operations-members";
import { OperationsRuntime } from "../operations-workspaces";

type SectionProps = { params: Promise<{ section: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: SectionProps) {
  const { section } = await params;
  const page = operationsSections.find(item => item.id === section);
  return {
    title: `ADMIN · ${page?.label ?? "产品运营"} · ${BRAND.displayName}`,
    icons: { icon: "/favicon-operations.ico" },
  };
}

export default async function OperationsSectionPage({ params }: SectionProps) {
  const { section } = await params;
  const page = operationsSections.find(item => item.id === section);
  if (!page) notFound();

  const cookie = (await headers()).get("cookie");
  const gate = await readWorkforceEntryGate(cookie);
  const registration = section === "permissions" && gate === null ? productRegistrations.read("workforce") : null;
  const directory = registration?.status === "ready" ? await productPlanes.readWorkforceDirectory(
    new Request(new URL("/operations/permissions", registration.registration.appOrigin), { headers: cookie ? { cookie } : undefined }),
  ) : null;
  return (
    <OperationsEntry gate={gate} destination={operationsHref(section)}>
      {gate === null && (section === "runtime" ? <OperationsRuntime /> : section === "permissions"
        ? <OperationsMembers directory={directory ?? { state: "unavailable" }} />
        : (
        <SettingsPageTemplate header={<ViewHeader title={page.label}
          description={page.description}
          action={<ButtonLink href="/operations" variant="ghost">返回运营概览</ButtonLink>} />}>
          <div><StatusBadge tone="neutral">规划中</StatusBadge></div>
        </SettingsPageTemplate>
      ))}
    </OperationsEntry>
  );
}
