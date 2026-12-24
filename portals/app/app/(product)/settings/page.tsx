import { requireProductPage, type ProductPageQuery } from "../../access/require-product-page";
import { workspaceLabelFor } from "../../auth/lib/display";
import { readWorkspaceSession } from "../../auth/lib/workspace-session";
import { DetailList, DetailRow, SectionHeader, Stack, ViewHeader } from "../../ds";
import { SettingsPageTemplate } from "../../framework/page-templates";
import { productRoutes } from "../../framework/product-experience";

export const dynamic = "force-dynamic";

export default async function WorkspaceSettingsPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.settings, searchParams);
  const session = await readWorkspaceSession();
  const workspace = session.status === "ready" ? workspaceLabelFor(session.user) : "本地工作空间";

  return <SettingsPageTemplate header={<ViewHeader title={"\u7cfb\u7edf\u914d\u7f6e"} />}>
    <Stack gap="md">
      <SectionHeader title="当前空间" />
      <DetailList labelWidth="compact"><DetailRow label="工作空间">{workspace || "未命名工作空间"}</DetailRow></DetailList>
    </Stack>
  </SettingsPageTemplate>;
}
