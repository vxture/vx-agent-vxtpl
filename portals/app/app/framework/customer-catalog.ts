import type { ProductCatalogDefinition, ProductPageDefinition } from "@vxturestudio/app-framework/shell";
import type { IconName } from "@vxture/design-system";
import { isWorkRecordId, productExperience, productRoutes, showTenantPlatformOverview } from "./product-experience";
import { settingsModule } from "./settings-catalog";

type Page = ProductPageDefinition & {
  readonly loginReturn?: true;
  readonly ownsRightPanel?: true;
  readonly launcher?: {
    readonly placement?: "shortcut" | "new-tab";
    readonly icon?: IconName;
  };
};
export type CatalogDefinition = Omit<ProductCatalogDefinition, "modules"> & {
  readonly modules: readonly (Omit<ProductCatalogDefinition["modules"][number], "pages"> & { readonly pages: readonly Page[] })[];
};
const workbenchPages: readonly Page[] = [
  { id: "home", label: "\u5de5\u4f5c\u603b\u89c8", icon: "home", description: "\u67e5\u770b\u5de5\u4f5c\u6982\u51b5\u4e0e\u6700\u8fd1\u7684\u5de5\u4f5c\u8bb0\u5f55", href: productRoutes.home, loginReturn: true, kind: "home", shell: "home", launcher: { placement: "shortcut", icon: "squares-four" } },
  { id: "work", label: "\u5168\u90e8\u5de5\u4f5c", icon: "clock-counter-clockwise", description: "\u67e5\u770b\u5f53\u524d\u5de5\u4f5c\u7a7a\u95f4\u7684\u5de5\u4f5c\u8bb0\u5f55", href: productRoutes.work, loginReturn: true, kind: "collection", shell: "page" },
  { id: "activity", label: "\u6700\u8fd1\u6d3b\u52a8", icon: "graph", description: "\u67e5\u770b\u8fd1\u671f\u5de5\u4f5c\u6d3b\u52a8\u53ca\u5bf9\u5e94\u7ed3\u679c", href: productRoutes.activity, loginReturn: true, kind: "monitor", shell: "page" },
  { id: "release-checklist", label: "\u53d1\u5e03\u68c0\u67e5", icon: "list-checks", description: "\u67e5\u770b\u4ea4\u4ed8\u524d\u7684\u68c0\u67e5\u9879\u53ca\u5904\u7406\u7ed3\u679c", href: productRoutes.releaseChecklist, loginReturn: true, kind: "workspace", shell: "page" },
  { id: "consultation", label: "\u4e13\u4e1a\u54a8\u8be2", icon: "chat-circle", description: "\u57fa\u4e8e\u77e5\u8bc6\u5e93\u548c\u516c\u5f00\u6765\u6e90\u5f00\u5c55\u54a8\u8be2\u95ee\u7b54", href: productRoutes.consultation, ownsRightPanel: true, loginReturn: true, kind: "workspace", shell: "full" },
  { id: "assistant", label: "\u8d85\u7ea7\u5c0f\u5f71", icon: "workspace", description: "\u6253\u5f00\u534f\u4f5c\u753b\u5e03\u548c\u5bf9\u8bdd", href: productRoutes.assistant, loginReturn: true, kind: "workspace", shell: "focus", launcher: { placement: "shortcut" } },
  ...(productExperience.example?.href === productRoutes.play
    ? [{ id: "play", label: productExperience.example.label, icon: "play", description: "\u5f00\u59cb Emberstorm \u6311\u6218",
        href: productRoutes.play, loginReturn: true, kind: "execution", shell: "full", launcher: { placement: "new-tab" } } as const]
    : []),
];

export const customerCatalog: CatalogDefinition = {
  plane: "customer", homePageId: "home", modules: [
    { id: "workbench", label: "\u5de5\u4f5c\u7a7a\u95f4", pages: workbenchPages },
    settingsModule,
    { id: "product", label: "\u4ea7\u54c1\u80fd\u529b", pages: [
      ...(showTenantPlatformOverview ? [{ id: "platform-check", label: "\u63a5\u5165\u6982\u51b5", icon: "plugs-connected", description: "\u67e5\u770b\u5f53\u524d\u5de5\u4f5c\u7a7a\u95f4\u7684\u4ea7\u54c1\u5f00\u901a\u4e0e\u4f7f\u7528\u72b6\u6001", href: productRoutes.platformCheck, kind: "overview", shell: "page" } as const] : []),
      { id: "entitlement", label: "\u6743\u76ca\u89c4\u5219", icon: "chart-bar", description: "\u67e5\u770b\u5957\u9910\u6743\u76ca\u89c4\u5219", href: productRoutes.entitlementMatrix, loginReturn: true, kind: "overview", shell: "page" },
      { id: "help", label: "\u4f7f\u7528\u5e2e\u52a9", icon: "help", description: "\u67e5\u770b\u4ea7\u54c1\u529f\u80fd\u3001\u5de5\u4f5c\u8bb0\u5f55\u548c\u5e73\u53f0\u63a5\u5165\u7684\u4f7f\u7528\u65b9\u6cd5", href: productRoutes.help, loginReturn: true, kind: "overview", shell: "page" },
    ] },
  ],
};

const loginReturnPaths = new Set(
  customerCatalog.modules.flatMap(module => module.pages.filter(page => page.loginReturn).map(page => page.href)),
);

export function isCustomerLoginReturnPath(pathname: string) {
  if (loginReturnPaths.has(pathname) || pathname === productRoutes.chat) return true;
  const prefix = productRoutes.work + "/";
  return pathname.startsWith(prefix) && isWorkRecordId(pathname.slice(prefix.length));
}
