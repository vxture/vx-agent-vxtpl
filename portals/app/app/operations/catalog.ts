import type { ProductPageDefinition } from "@vxturestudio/app-framework/shell";
import type { IconName } from "@vxture/design-system";

type OperationsSection = Pick<ProductPageDefinition, "id" | "label" | "description" | "kind"> & { icon: IconName };

const sectionGroups = [
  { id: "operations", label: "运营工作区", pages: [
    { id: "capabilities", label: "产品能力", icon: "squares-four", description: "能力目录和生效状态的读取接口待接入。", kind: "collection" },
    { id: "content", label: "产品内容", icon: "file-text", description: "内容草稿、预览与发布接口待接入。", kind: "workspace" },
    { id: "permissions", label: "运营权限", icon: "shield-check", description: "查看平台成员和当前角色。", kind: "collection" },
  ] },
  { id: "configuration", label: "产品配置", pages: [
    { id: "config-general", label: "板块推荐", icon: "star", description: "设置各板块在启动器中显示的 HotFire 推荐等级。", kind: "workspace" },
    { id: "config-capabilities", label: "能力配置", icon: "faders", description: "能力开关及配置版本接口待接入。", kind: "workspace" },
    { id: "config-runtime", label: "运行策略", icon: "list-checks", description: "时限、恢复及观测策略的配置接口待接入。", kind: "workspace" },
    { id: "config-versions", label: "配置版本", icon: "clipboard", description: "版本查询、比较与恢复接口待接入。", kind: "monitor" },
  ] },
  { id: "assurance", label: "运行与接入", pages: [
    { id: "runtime", label: "运行状态", icon: "graph", description: "查看已接通的运行依赖和观测状态。", kind: "monitor" },
    { id: "audit", label: "操作审计", icon: "clipboard", description: "按授权范围查询和导出审计记录的接口待接入。", kind: "monitor" },
  ] },
] as const satisfies readonly { id: string; label: string; pages: readonly OperationsSection[] }[];

export const operationsHref = (id: string) => `/operations/${id}`;
export const operationsPaths = {
  home: "/operations",
  help: operationsHref("help"),
  integration: operationsHref("integration"),
  sample: operationsHref("integration/sample"),
  verification: operationsHref("integration/verification"),
} as const;

const home = {
  id: "operations", label: "运营概览", icon: "home", description: "查看产品运营能力",
  href: operationsPaths.home, kind: "overview", shell: "workspace",
  launcher: { placement: "shortcut", icon: "squares-four" },
} as const;
const assurancePages = [
  { id: "operations-help", label: "运营帮助", icon: "help", description: "查看运营权限和接入验证的使用说明",
    href: operationsPaths.help, kind: "overview", shell: "page", navigation: false },
  { id: "integration", label: "平台接入", icon: "plugs-connected", description: "查看平台接入验证和回执",
    href: operationsPaths.integration, kind: "workspace", shell: "workspace" },
  { id: "integration-sample", label: "登记工作区验收", icon: "clipboard", description: "执行登记样本并查看回执",
    href: operationsPaths.sample, parentId: "integration", kind: "execution", shell: "workspace", navigation: false },
  { id: "integration-verification", label: "接入验证", icon: "clipboard", description: "查看授权范围和验证结果",
    href: operationsPaths.verification, parentId: "integration", kind: "execution", shell: "workspace", navigation: false },
] as const;

const sections = sectionGroups.map(group => ({
  id: group.id, label: group.label,
  pages: group.pages.map(page => ({ ...page, href: operationsHref(page.id), shell: "workspace" as const })),
}));

export const operationsSections = sections.flatMap(group => group.pages);
export const operationsCatalog = {
  plane: "workforce", homePageId: home.id,
  modules: sections.map(group => ({
    ...group,
    pages: [
      ...(group.id === "operations" ? [home] : []),
      ...group.pages,
      ...(group.id === "assurance" ? assurancePages : []),
    ],
  })),
} as const;
