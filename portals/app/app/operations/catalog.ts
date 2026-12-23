import type { ProductPageDefinition } from "@vxturestudio/app-framework/shell";
import type { IconName } from "@vxture/design-system";

type OperationsSection = Pick<ProductPageDefinition, "id" | "label" | "description" | "kind"> & { icon: IconName };

export const operationsModules = [
  { id: "operations", label: "运营工作区", pages: [
    { id: "capabilities", label: "产品能力", icon: "squares-four", description: "能力目录和生效状态的读取接口待接入。", kind: "collection" },
    { id: "content", label: "产品内容", icon: "file-text", description: "内容草稿、预览与发布接口待接入。", kind: "workspace" },
    { id: "permissions", label: "运营权限", icon: "shield-check", description: "查看平台成员和当前角色。", kind: "collection" },
  ] },
  { id: "configuration", label: "产品配置", pages: [
    { id: "config-general", label: "基础设置", icon: "settings", description: "生效配置和变更提交流程待接入。", kind: "workspace" },
    { id: "config-capabilities", label: "能力配置", icon: "faders", description: "能力开关及配置版本接口待接入。", kind: "workspace" },
    { id: "config-runtime", label: "运行策略", icon: "list-checks", description: "时限、恢复及观测策略的配置接口待接入。", kind: "workspace" },
    { id: "config-versions", label: "配置版本", icon: "clipboard", description: "版本查询、比较与恢复接口待接入。", kind: "monitor" },
  ] },
  { id: "assurance", label: "运行与接入", pages: [
    { id: "runtime", label: "运行状态", icon: "graph", description: "查看已接通的运行依赖和观测状态。", kind: "monitor" },
    { id: "audit", label: "操作审计", icon: "clipboard", description: "按授权范围查询和导出审计记录的接口待接入。", kind: "monitor" },
  ] },
] as const satisfies readonly { id: string; label: string; pages: readonly OperationsSection[] }[];

export const operationsSections = operationsModules.flatMap(module => [...module.pages] as OperationsSection[]);
export const operationsHref = (id: string) => `/operations/${id}`;
