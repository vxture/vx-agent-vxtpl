import { requireProductPage, type ProductPageQuery } from "../../../access/require-product-page";
import { ButtonLink } from "../../../ds";
import { ResultPageTemplate } from "../../../framework/page-templates";
import { productRoutes } from "../../../framework/product-experience";
import { ALL_WORK_PAGE_SIZE, toFrameworkWorkItem } from "../../../framework/recent-work";
import { readRecentWork } from "../../../framework/recent-work.server";
import { ActivityFeed } from "./activity-feed";

export const dynamic = "force-dynamic";

export default async function ActivityPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.activity, searchParams);
  const work = await readRecentWork(ALL_WORK_PAGE_SIZE);
  if (work.status !== "ready") return <ResultPageTemplate title="无法查看最近活动"
    description={work.status === "locked" ? "当前工作空间没有活动记录的查看权限。" : "暂时无法读取活动记录。"}
    actions={<ButtonLink href={productRoutes.home}>返回工作首页</ButtonLink>} />;

  const items = work.items.map(toFrameworkWorkItem).map(item => ({
    id: item.id, title: item.title, description: item.description ?? item.kind,
    occurredAt: item.updatedAt, href: item.href, status: item.status.label,
  }));
  return <ActivityFeed items={items} />;
}
