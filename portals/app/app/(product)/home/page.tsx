import { BRAND } from "@vxtpl/shared/brand";
import { gateLoginHref } from "../../access/destination";
import { WorkspaceHomePage } from "../../framework/home-sections";
import { ProductContent } from "../../framework/product-content";
import { productExperience, productRoutes } from "../../framework/product-experience";
import { HOME_WORK_LIMIT } from "../../framework/recent-work";
import { readRecentWork } from "../../framework/recent-work.server";

export const dynamic = "force-dynamic";

const headlineRotation = {
  settings: productExperience.homeHeadline,
  storageKey: `${BRAND.productCode}-home-headline-order-v2`,
};

export default async function WorkspaceHome() {
  const work = await readRecentWork(HOME_WORK_LIMIT);
  const records = work.status === "ready" ? work.items : [];
  const latest = records[0];
  const signedOut = work.status === "anonymous";
  const chat = signedOut ? gateLoginHref(productRoutes.chat) : productRoutes.chat;
  const assistant = signedOut ? gateLoginHref(productRoutes.assistant) : productRoutes.assistant;
  const example = productExperience.example;

  return (
    <ProductContent className="workspace-overview">
      <WorkspaceHomePage
        hero={{
          eyebrow: "工作总览",
          title: headlineRotation.settings.pool[0],
          description: "继续最近的工作，或用助手梳理下一步。",
          actions: [
            { id: "chat", label: signedOut ? "登录后开始对话" : "开始对话", href: chat, icon: "chat-circle" },
            ...(latest ? [{ id: "latest", label: "查看上次记录", href: `${productRoutes.work}/${latest.id}`, secondary: true }] : []),
          ],
        }}
        headlineRotation={headlineRotation}
        metrics={work.status === "ready" ? {
          title: "挑战概况",
          description: "最近六次挑战",
          items: [
            { id: "finished", label: "完成挑战", value: records.length, unit: "次", href: productRoutes.work, icon: "flag" },
            { id: "qualified", label: "达成目标", value: records.filter(item => item.status.tone === "success").length, unit: "次", icon: "target" },
            { id: "progress", label: "最高进度", value: records.length ? Math.max(...records.map(item => item.progress?.percent ?? 0)) : null, unit: "%", icon: "chart-line" },
          ],
        } : undefined}
        recentWork={work.status === "ready" ? {
          ...work,
          items: records.map(({ progress, ...record }) => ({
            ...record,
            href: `${productRoutes.work}/${record.id}`,
            ...(progress ? { progress: { ...progress, stages: progress.stages.map(stage => ({ ...stage, id: stage.label })) } } : {}),
          })),
        } : work}
        allWorkHref={work.status === "ready" ? productRoutes.work : undefined}
        locale="zh-CN"
        quickActions={{
          title: "常用操作",
          items: [
            { id: "start-chat", title: "开始对话", icon: "chat-circle", href: chat },
            ...(example ? [{ id: "challenge", title: example.label, icon: "play" as const, href: example.href }] : []),
          ],
        }}
        shortcuts={{
          title: "快捷入口",
          items: [
            { id: "history", title: "全部工作", icon: "clock-counter-clockwise", href: productRoutes.work },
            { id: "access", title: "权益规则示例", icon: "chart-bar", href: productRoutes.entitlementMatrix },
          ],
        }}
        recommendedAgents={{
          title: "相关智能体",
          items: [{ id: "assistant", name: "小影", description: "梳理思路、查找资料和拆解任务。", href: assistant }],
        }}
      />
    </ProductContent>
  );
}
