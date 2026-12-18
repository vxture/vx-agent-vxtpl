"use client";

import Link from "next/link";
import { ShellSidebarFrame, ShellSidebarNav, type ShellNavSection } from "../ds";
import { useProductPreferences } from "./product-preferences";

/** Configuration navigation composes the DS frame and panel without local items. */
export function ManagementNavigation({ sections, pathname, collapsed, onToggleCollapsed, storageKeyPrefix, domainName, className, drawer = false }: {
  sections: ShellNavSection[];
  pathname: string;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  storageKeyPrefix: string;
  domainName?: string;
  className?: string;
  drawer?: boolean;
}) {
  const zh = useProductPreferences().locale === "zh-CN";
  return <ShellSidebarFrame mode={collapsed ? "collapsed" : "expanded"} className={className}>
    <ShellSidebarNav sections={sections} domainName={domainName} collapsed={collapsed}
      onToggleCollapsed={onToggleCollapsed} isActive={href => href === pathname}
      storageKeyPrefix={storageKeyPrefix} linkComponent={Link}
      labels={zh ? {
        expandNav: "\u5c55\u5f00\u5bfc\u822a", collapseNav: drawer ? "\u5173\u95ed\u5bfc\u822a" : "\u6536\u8d77\u5bfc\u822a",
        expandAllGroups: "\u5c55\u5f00\u5168\u90e8\u5206\u7ec4", collapseAllGroups: "\u6536\u8d77\u5168\u90e8\u5206\u7ec4",
      } : { expandNav: "Expand navigation", collapseNav: drawer ? "Close navigation" : "Collapse navigation", expandAllGroups: "Expand all groups", collapseAllGroups: "Collapse all groups" }} />
  </ShellSidebarFrame>;
}
