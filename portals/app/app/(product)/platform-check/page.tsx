import { notFound, redirect } from "next/navigation";
import { readWorkspaceSession } from "../../auth/lib/workspace-session";
import { Banner, Stack, StatusBadge } from "@vxture/design-system/server";
import { DetailList, DetailRow, ViewHeader } from "@vxture/design-system";
import { readWorkspaceGates } from "../../entitlement/workspace-authority";
import type { SubscriptionStatus } from "../../entitlement/types";
import { productGateHref, productRoutes, showTenantPlatformOverview } from "../../framework/product-experience";

export const dynamic = "force-dynamic";

const subscriptionLabels: Record<SubscriptionStatus, string> = {
  active: "有效", expiring: "即将到期", trialing: "试用中", overdue: "已逾期",
  suspended: "已暂停", expired: "已到期", cancelled: "已取消",
};

export default async function TenantPlatformOverviewPage() {
  if (!showTenantPlatformOverview) notFound();
  const session = await readWorkspaceSession();
  if (session.status === "anonymous" || session.status === "no-workspace") redirect(productGateHref(productRoutes.platformCheck));
  if (session.status !== "ready") notFound();
  const summary = await readWorkspaceGates(session).catch(() => null);
  return <Stack gap="md">
    <ViewHeader title="接入概况" icon="plugs-connected" description="查看当前工作空间的订阅与产品使用权限。" />
    {summary ? <DetailList labelWidth="compact">
      <DetailRow label="订阅状态">{summary.entitlement.status ? subscriptionLabels[summary.entitlement.status] : "无订阅"}</DetailRow>
      <DetailRow label="产品使用权限">
        <StatusBadge tone={summary.gates.productAccess ? "success" : "neutral"}>
          {summary.gates.productAccess ? "可使用" : summary.gates.seatRequired ? "待分配席位" : "当前不可用"}
        </StatusBadge>
      </DetailRow>
    </DetailList> : <Banner tone="warning" title="暂时无法读取当前工作空间的接入概况" />}
  </Stack>;
}
