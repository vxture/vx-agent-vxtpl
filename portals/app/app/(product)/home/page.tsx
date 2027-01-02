import { BRAND } from "@vxtpl/shared/brand";
import { requireProductPage, type ProductPageQuery } from "../../access/require-product-page";
import { WorkspaceHomePage } from "../../framework/page-templates";
import { homeAssistantHref, productExperience, productRoutes, workRecordHref } from "../../framework/product-experience";
import { HOME_WORK_LIMIT, toFrameworkWorkItem } from "../../framework/recent-work";
import { examplePresentation } from "../../framework/example-presentation";
import { readRecentWork } from "../../framework/recent-work.server";

export const dynamic = "force-dynamic";

const headlineRotation = {
  settings: productExperience.homeHeadline,
  storageKey: `${BRAND.productCode}-home-headline-order-v2`,
};

export default async function WorkspaceHome({ searchParams }: { searchParams: Promise<ProductPageQuery> }) {
  await requireProductPage(productRoutes.home, searchParams);
  const work = await readRecentWork(HOME_WORK_LIMIT);
  const records = work.status === "ready" ? work.items : [];
  const latest = records[0];
  const example = productExperience.example;

  return (
      <WorkspaceHomePage
        hero={{
          eyebrow: "工作总览",
          title: headlineRotation.settings.pool[0],
          description: "继续最近的工作，或用助手梳理下一步。",
          actions: [
            { id: "chat", label: "开始对话", href: homeAssistantHref, icon: "chat-circle" },
            ...(latest ? [{ id: "latest", label: "查看上次记录", href: workRecordHref(latest.id), secondary: true }] : []),
          ],
        }}
        headlineRotation={headlineRotation}
        metrics={example && work.status === "ready" ? examplePresentation.homeMetrics?.(records) : undefined}
        recentWork={work.status === "ready" ? {
          ...work,
          items: records.map(toFrameworkWorkItem),
        } : work}
        allWorkHref={work.status === "ready" ? productRoutes.work : undefined}
        locale="zh-CN"
        quickActions={{
          title: "常用操作",
          items: [
            { id: "start-chat", title: "开始对话", icon: "chat-circle", href: homeAssistantHref },
            ...(example ? [{ id: "challenge", title: example.label, icon: "play" as const, href: example.href }] : []),
          ],
        }}
        recommendedAgents={{
          title: "相关智能体",
          items: [{ id: "assistant", name: "小影", description: "梳理思路、查找资料和拆解任务。", href: productRoutes.assistant }],
        }}
      />
  );
}
