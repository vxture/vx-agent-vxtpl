import Link from "next/link";
import { PanelCard, PanelItem, PanelList, Section, StatusBadge, ViewHeader } from "@vxture/design-system";
import { requireProductPage, type ProductPageQuery } from "../../../access/require-product-page";
import { ButtonLink } from "../../../ds";
import { ListPageTemplate, ResultPageTemplate } from "../../../framework/page-templates";
import { productRoutes, workRecordHref } from "../../../framework/product-experience";
import { ALL_WORK_PAGE_SIZE } from "../../../framework/recent-work";
import { readRecentWork } from "../../../framework/recent-work.server";
import { RefreshActivity } from "./activity-feed";

export const dynamic = "force-dynamic";

const activityDate = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Shanghai",
});

export default async function ActivityPage({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.activity, searchParams);
  const work = await readRecentWork(ALL_WORK_PAGE_SIZE);
  if (work.status !== "ready") return <ResultPageTemplate title="无法查看最近活动"
    description={work.status === "locked" ? "当前工作空间没有活动记录的查看权限。" : "暂时无法读取活动记录。"}
    actions={<><RefreshActivity /><ButtonLink href={productRoutes.home}>返回工作首页</ButtonLink></>} />;

  return <ListPageTemplate
    header={<ViewHeader title="最近活动" icon="clock" description="查看最近更新的工作记录。" action={<RefreshActivity />} />}
    table={<Section title="当前空间更新" icon="workspace" headerVariant="plain">
      <PanelCard level={2} title="最近工作更新" icon="clock">
        <PanelList empty="当前空间暂无活动">
          {work.items.map(item => <PanelItem key={item.id}
            main={<div>
              <Link href={workRecordHref(item.id)} className="text-label-lg hover:underline">{item.title}</Link>
              <div className="text-body-small text-muted-foreground">
                <time dateTime={item.updatedAt}>{activityDate.format(new Date(item.updatedAt))}</time>
                {" · "}{item.description ?? item.kind}
              </div>
            </div>}
            trail={<StatusBadge tone={item.status.tone}>{item.status.label}</StatusBadge>} />)}
        </PanelList>
      </PanelCard>
    </Section>}
  />;
}
