import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { BRAND } from "@vxtpl/shared/brand";
import { ButtonLink } from "../../ds";
import { StatusBadge } from "@vxture/design-system/server";
import { ViewHeader } from "@vxture/design-system";
import { SettingsPageTemplate } from "../../framework/page-templates";
import { productPlanes, productRegistrations } from "../../product-host/runtime";
import { operationsPaths, operationsSections } from "../catalog";
import { readWorkforceEntryGate } from "../entry-access";
import { OperationsEntry } from "../operations-entry";
import { OperationsMembers } from "../operations-members";
import { OperationsRuntime } from "../operations-workspaces";
import { LauncherEditor } from "../launcher-editor";
import { hasLauncherRecommendation } from "../launcher-settings";
import { readLauncherWorkflow } from "../launcher-workforce.server";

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
  const launcher = section === "config-general" && gate === null && hasLauncherRecommendation
    ? await readLauncherWorkflow(cookie).then(context => ({ context, unavailable: false }), () => ({ context: null, unavailable: true }))
    : null;
  const registration = section === "permissions" && gate === null ? productRegistrations.read("workforce") : null;
  const directory = registration?.status === "ready" ? await productPlanes.readWorkforceDirectory(
    new Request(new URL(page.href, registration.registration.appOrigin), { headers: cookie ? { cookie } : undefined }),
  ) : null;
  return (
    <OperationsEntry gate={gate} destination={page.href}>
      {gate === null && (section === "runtime" ? <OperationsRuntime /> : section === "permissions"
        ? <OperationsMembers directory={directory ?? { state: "unavailable" }} />
        : launcher?.context ? <LauncherEditor key={launcher.context.scopeKey} context={launcher.context} />
        : (
        <SettingsPageTemplate header={<ViewHeader title={page.label}
          description={page.description}
          action={<ButtonLink href={operationsPaths.home} variant="ghost">返回运营概览</ButtonLink>} />}>
          <div><StatusBadge tone="neutral">{launcher ? launcher.unavailable ? "配置暂不可用" : "当前账号无配置读取权限" : "规划中"}</StatusBadge></div>
        </SettingsPageTemplate>
      ))}
    </OperationsEntry>
  );
}
