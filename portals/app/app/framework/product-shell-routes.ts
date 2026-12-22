import type { Plane } from "@vxturestudio/app-framework/contracts";
import { createProductCatalog, type ProductCatalogDefinition, type ProductPageDefinition } from "@vxturestudio/app-framework/shell";
import type { IconName, ShellLauncherGroup, ShellNavSection } from "@vxture/design-system";
import { productExperience, productRoutes } from "./product-experience";
import { managementPages, previewModule } from "./preview-catalog";

type Page = ProductPageDefinition & { readonly icon: IconName };
const workRecord = {
  id: "work-record", kind: "detail", shell: "workspace",
} as const;

const baseCustomerPages: Page[] = [
  { id: "home", label: "工作总览", icon: "home", description: "工作概况与最近的挑战", href: productRoutes.home, kind: "home", shell: "home" },
  { id: "work", label: "全部工作", icon: "clock-counter-clockwise", description: "查看当前工作空间的挑战记录", href: productRoutes.work, kind: "collection", shell: "workspace" },
  { id: "chat", label: "对话工作台", icon: "chat-circle", description: "和小影对话并查看任务结果", href: productRoutes.chat, kind: "workspace", shell: "full" },
  { id: "chat-verification", label: "对话调用验收", icon: "plugs-connected", description: "验证 Atlas 路由、模型直调和 Runos 能力", href: productRoutes.chatVerification, kind: "workspace", shell: "full", parentId: "chat", navigation: false },
  { id: "assistant", label: "协作空间", icon: "workspace", description: "与小影协作并查看成果", href: productRoutes.assistant, kind: "workspace", shell: "focus" },
];
if (productExperience.example?.href === productRoutes.play) {
  baseCustomerPages.push({ id: "play", label: productExperience.example.label, icon: "play", description: "开始 Emberstorm 挑战", href: productRoutes.play, kind: "execution", shell: "full" });
}

function project(definition: ProductCatalogDefinition) {
  const catalog = createProductCatalog(definition).project({ permissions: [] });
  const sections: ShellNavSection[] = catalog.groups.map(group => ({
    id: group.id,
    title: group.label,
    items: group.pages.map(page => ({ label: page.label, href: page.href, icon: page.icon as IconName })),
  }));
  // FW renders the first destination separately as the Launcher shortcut.
  const shortcut = catalog.navigation[0];
  const launcherGroups: ShellLauncherGroup[] = catalog.groups.map(group => ({
    key: group.id,
    label: group.label,
    items: group.pages.filter(page => page.id !== shortcut?.id).map(page => ({
      key: page.id,
      label: page.label,
      icon: page.icon as IconName,
    })),
  })).filter(group => group.items.length > 0);
  return { catalog, sections, launcherGroups, destinations: catalog.navigation };
}

const customerCatalog: ProductCatalogDefinition = {
  plane: "customer", homePageId: "home", modules: [
    { id: "workbench", label: "工作空间", pages: baseCustomerPages },
    { id: "product", label: "产品能力", pages: [
      { id: "platform-check", label: "平台接入演示", icon: "plugs-connected", description: "核验客户侧平台能力", href: productRoutes.platformCheck, kind: "overview", shell: "page" },
      { id: "entitlement", label: "权益规则", icon: "chart-bar", description: "查看套餐权益规则", href: productRoutes.entitlementMatrix, kind: "overview", shell: "page" },
      { id: "help", label: "使用帮助", icon: "help", description: "查看挑战、工作记录和平台接入的使用方法", href: productRoutes.help, kind: "overview", shell: "page" },
      { id: "status", label: "运行状态", icon: "pulse", description: "查看产品运行诊断", href: "/status", kind: "monitor", shell: "page", navigation: false },
    ] },
  ],
};

const layouts = {
  customer: project(customerCatalog),
  workforce: project({
    plane: "workforce", homePageId: "operations", modules: [{
      id: "operations", label: "产品运营", pages: [
        { id: "operations", label: "运营概览", icon: "home", description: "查看产品运营能力", href: "/operations", kind: "overview", shell: "workspace" },
        { id: "integration", label: "平台接入", icon: "plugs-connected", description: "查看平台接入验证和回执", href: "/operations/integration", kind: "workspace", shell: "workspace" },
      ],
    }],
  }),
};
const preview = project({ ...customerCatalog, modules: [...customerCatalog.modules, previewModule] });

export function productShellRoute(plane: Plane, pathname: string, developerPreview = false) {
  const isPreview = plane === "customer" && developerPreview;
  const { catalog, ...navigation } = isPreview ? preview : layouts[plane];
  const home = catalog.home!.href;
  if (plane === "customer" && pathname.startsWith(`${productRoutes.work}/`)) {
    return { home, ...navigation, activePath: productRoutes.work, activeDestinationPath: productRoutes.work, page: workRecord };
  }
  const page = catalog.resolve(pathname) ?? { id: "product-page", kind: "overview", shell: "page" } as const;
  const management = isPreview && managementPages.some(item => item.href === pathname);
  const sections: ShellNavSection[] = management ? [
    { id: "framework-tables", title: "Tables", items: managementPages.map(({ href, title, icon }) => ({ href, label: title, icon })) },
    { id: "framework-examples", title: "Examples", items: [
      { href: productRoutes.frameworks, label: "Framework catalogue", icon: "squares-four" },
    ] },
  ] : isPreview ? navigation.sections.filter(section => section.id === previewModule.id) : navigation.sections;
  const activeDestinationPath = catalog.active(pathname)?.href ?? pathname;
  const activePath = management ? pathname : activeDestinationPath;
  return { home, ...navigation, sections, activePath, activeDestinationPath, page };
}
