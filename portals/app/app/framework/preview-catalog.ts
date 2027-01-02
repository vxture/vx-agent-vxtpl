import type { CatalogDefinition } from "./customer-catalog";
import { productRoutes } from "./product-experience";

const base = productRoutes.frameworks;
export const threePanePreviewPath = `${base}/three-pane`;

export const frameworkSamples = [
  { key: "home", title: "Home", href: productRoutes.home, summary: "Product workspace overview", icon: "home" },
  { key: "business", title: "Business", href: `${base}/business`, summary: "Workspace with navigation, a draft and properties", icon: "workspace" },
  { key: "three-pane", title: "Three-pane workspace", href: threePanePreviewPath, summary: "Section navigation, release review and an assistant", icon: "sidebar" },
  { key: "canvas", title: "Map canvas", href: `${base}/canvas`, summary: "Full-width stage with focus and fullscreen controls", icon: "map-pin" },
  { key: "settings", title: "产品设置", href: `${base}/settings`, summary: "查看产品标识与显示偏好入口", icon: "settings" },
  { key: "gate", title: "Gate", href: productRoutes.gate, summary: "Workspace access and entitlement checkpoint", icon: "shield-check" },
  { key: "management", title: "Management", href: `${base}/management`, summary: "Read-only, row selection and bulk selection tables", icon: "table" },
] as const;

export const managementPages = [
  { key: "catalog", title: "Read-only table", href: `${base}/management`, summary: "Read-only index", icon: "table" },
  { key: "select", title: "Row selection", href: `${base}/management/select`, summary: "Individual selection", icon: "check" },
  { key: "bulk", title: "Bulk selection", href: `${base}/management/bulk`, summary: "Selection of visible results", icon: "list-checks" },
] as const;

export const previewModule = {
  id: "framework-examples",
  label: "Framework examples",
  pages: [
    { id: "framework-catalogue", label: "Framework catalogue", icon: "squares-four",
      description: "Browse the development samples", href: base, kind: "overview", shell: "page" },
    ...frameworkSamples.filter(item => item.key !== "home" && item.key !== "gate").map(item => ({
      id: `framework-${item.key}`, label: item.title, icon: item.icon, description: item.summary, href: item.href,
      kind: "workspace" as const,
      shell: item.key === "canvas" || item.key === "three-pane" ? "full" as const : item.key === "settings" ? "page" as const : "workspace" as const,
      ...(item.key === "three-pane" ? { ownsRightPanel: true as const } : {}),
      ...(item.key === "canvas" ? { launcher: { placement: "new-tab" as const } } : {}),
    })),
    ...managementPages.filter(item => item.key !== "catalog").map(item => ({
      id: `framework-management-${item.key}`, label: item.title, icon: item.icon,
      description: item.summary, href: item.href, kind: "collection" as const, shell: "workspace" as const,
      parentId: "framework-management", navigation: false,
    })),
  ],
} satisfies CatalogDefinition["modules"][number];
