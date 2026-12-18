import type { ComponentProps } from "react";
import type { ShellPanelRow } from "../ds";
import { productExperience, productRoutes } from "./product-experience";

export interface LauncherDestination {
  readonly key: string;
  readonly label: string;
  readonly description?: string;
  readonly icon: ComponentProps<typeof ShellPanelRow>["icon"];
  readonly href: string;
  readonly exact?: boolean;
  readonly newTab?: boolean;
  readonly disabled?: boolean;
}

export interface LauncherGroup {
  readonly key: string;
  readonly title: string;
  readonly items: readonly LauncherDestination[];
}

export interface LauncherCatalog {
  readonly shortcuts: readonly LauncherDestination[];
  readonly groups: readonly LauncherGroup[];
}

/** Product content only. Routes remain independently responsible for access. */
export function getProductLauncher(locale: "zh-CN" | "en-US", includeFrameworks = false): LauncherCatalog {
  const zh = locale === "zh-CN";
  const words = (cn: string, en: string) => zh ? cn : en;
  return {
    shortcuts: [
      { key: "home", label: words("\u9996\u9875", "Home"), icon: "home", href: productRoutes.home, exact: true },
      { key: "work", label: words("\u6211\u7684\u5de5\u4f5c", "My work"), icon: "folder", href: productRoutes.work },
    ],
    groups: [
      { key: "workspace", title: words("\u5de5\u4f5c\u4e2d\u5fc3", "Workspace"), items: [
        { key: "chat", label: words("AI \u5bf9\u8bdd", "AI chat"), icon: "sparkles", href: productRoutes.chat,
          description: words("\u5bf9\u8bdd\u3001\u8c03\u7528\u4e0e\u7ed3\u679c\u6838\u9a8c", "Conversations, tools and verified results") },
        ...(productExperience.example ? [{ key: "example", label: productExperience.example.label,
          href: productExperience.example.href, icon: "cube" as const,
          description: words("\u4ea7\u54c1\u4e1a\u52a1\u5165\u53e3", "Product workspace") }] : []),
      ] },
      ...(includeFrameworks ? [{ key: "frameworks", title: words("\u9875\u9762\u6846\u67b6", "Page frameworks"), items: [
        { key: "business", label: words("\u4e1a\u52a1\u5de5\u4f5c\u53f0", "Business workspace"), icon: "file-text",
          href: productRoutes.frameworks + "/business", description: words("\u8d44\u6e90\u3001\u4e3b\u5185\u5bb9\u4e0e\u4e0a\u4e0b\u6587", "Resources, content and context") },
        { key: "canvas", label: words("\u5168\u5c4f\u753b\u5e03", "Canvas"), icon: "globe",
          href: productRoutes.frameworks + "/canvas", description: words("\u5168\u5c4f\u821e\u53f0\u4e0e\u72ec\u7acb\u9762\u677f", "Fullscreen stage and panels") },
        { key: "management", label: words("\u7ba1\u7406\u5217\u8868", "Management"), icon: "table",
          href: productRoutes.frameworks + "/management", description: words("\u5217\u8868\u3001\u7b5b\u9009\u4e0e\u6279\u91cf\u64cd\u4f5c", "Lists, filters and bulk actions") },
      ] } satisfies LauncherGroup] : []),
      { key: "resources", title: words("\u516c\u5171\u8d44\u6e90", "Shared resources"), items: [
        ...(includeFrameworks ? [{ key: "resources", label: words("\u8d44\u6599\u4e0e\u6a21\u677f", "Resources and templates"), icon: "book-open" as const,
          href: productRoutes.frameworks + "/resources", description: words("\u6587\u6863\u3001\u6765\u6e90\u4e0e\u7248\u672c", "Documents, sources and versions") }] : []),
        { key: "platform", label: words("\u5e73\u53f0\u63a5\u5165", "Platform integration"), icon: "link",
          href: productRoutes.platformCheck, description: words("\u767b\u5f55\u3001\u6a21\u578b\u4e0e\u80fd\u529b\u9a8c\u8bc1", "Identity, model and capability checks") },
      ] },
    ],
  };
}

/** One current destination, regardless of ordering. Ignore disabled entries. */
export function currentLauncherKey(catalog: LauncherCatalog, pathname: string): string | undefined {
  return [...catalog.shortcuts, ...catalog.groups.flatMap(group => group.items)]
    .filter(item => !item.disabled && (pathname === item.href ||
      !item.exact && pathname.startsWith(item.href.replace(/\/$/, "") + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0]?.key;
}
