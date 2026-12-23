import { requireProductPage, type ProductPageQuery } from "../../access/require-product-page";
import { workspaceLabelFor } from "../../auth/lib/display";
import { readWorkspaceSession } from "../../auth/lib/workspace-session";
import { DetailList, DetailRow, SectionHeader, Stack, StatusBadge, ViewHeader } from "../../ds";
import { SettingsPageTemplate } from "../../framework/page-templates";
import { productRoutes } from "../../framework/product-experience";

export const dynamic = "force-dynamic";

export default async function WorkspaceSettingsPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.settings, searchParams);
  const session = await readWorkspaceSession();
  const workspace = session.status === "ready" ? workspaceLabelFor(session.user) : "本地工作空间";

  return <SettingsPageTemplate header={<ViewHeader title="空间设置" />}>
    <Stack gap="md">
      <SectionHeader title="当前空间" />
      <DetailList labelWidth="compact"><DetailRow label="工作空间">{workspace || "未命名工作空间"}</DetailRow></DetailList>
    </Stack>
    <Stack gap="md">
      <SectionHeader title="个人显示" />
      <p>从账号菜单设置主题、密度、字号和内容宽度。</p>
    </Stack>
    <Stack gap="md">
      <SectionHeader title="空间权限" action={<StatusBadge tone="neutral">规划中</StatusBadge>} />
      <p>空间业务角色管理与变更记录待接入。</p>
    </Stack>
  </SettingsPageTemplate>;
}
