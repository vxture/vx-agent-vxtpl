import { headers } from "next/headers";
import { BRAND } from "@vxtpl/shared/brand";
import { readWorkforceEntryGate } from "./entry-access";
import { OperationsEntry } from "./operations-entry";
import { ViewHeader } from "@vxture/design-system";
import { SettingsPageTemplate } from "../framework/page-templates";
import { productRegistrations } from "../product-host/runtime";
import { operationsOverviewEntries } from "./catalog";
import { readLauncherOverview } from "./launcher-workforce.server";

export const dynamic = "force-dynamic";
export const metadata = {
  title: `ADMIN · 产品运营 · ${BRAND.displayName}`,
  icons: { icon: "/favicon-operations.ico" },
};

export default async function OperationsPage() {
  const head = await headers();
  const cookie = head.get("cookie");
  const gate = await readWorkforceEntryGate(cookie);
  if (gate !== null) return <OperationsEntry gate={gate} />;

  const read = productRegistrations.read("workforce");
  const configuration = read.status === "ready" ? await readLauncherOverview(cookie, read.registration) : null;
  const configurationSummary = configuration?.state === "ready"
    ? (configuration.data.revision > 0 ? "已发布 · v" + configuration.data.revision : "使用默认配置")
    : configuration?.state === "denied" ? "当前账号无配置读取权限" : "配置暂不可用";
  return <OperationsEntry gate={null}>
    <SettingsPageTemplate
      header={<ViewHeader title="运营概览" icon="home" description="管理产品配置，查看运行状态和平台接入。" />}
      overviewItems={operationsOverviewEntries.map(({ id, href, label, icon, description }) => ({
        href, label, icon, description,
        summary: id === "config-general" ? configurationSummary : undefined,
      }))}
    />
  </OperationsEntry>;
}
