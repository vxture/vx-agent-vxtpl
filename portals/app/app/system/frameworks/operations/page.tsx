"use client";

import { ProductAiMark } from "../../../framework/product-ai-mark";


import { useState } from "react";
import { AdministrationGate, type AdministrationGateState } from "../../../access/administration-gate";
import { ManagementNavigation } from "../../../framework/management-navigation";
import { Button, Card, Icon, NativeSelect, ShellScopeButton, StatusBadge, Popover, PopoverTrigger, ShellPanelContent, ShellPanelHeader, ShellPanelSection, ShellPanelRow } from "../../../ds";
import { ProductHeader } from "../../../framework/product-chrome";
import { usePathname } from "next/navigation";
import { ProductHeaderSearch } from "../../../framework/product-header-search";
import type { LauncherCatalog } from "../../../framework/product-launcher-model";
import { ProductContent } from "../../../framework/product-content";
import "./operations.css";

const sections = [
  { key: "overview", title: "Overview", label: "\u603b\u89c8", detail: "\u4ea7\u54c1\u8fd0\u8425\u4e0e\u670d\u52a1\u8fd0\u884c\u6982\u89c8" },
  { key: "tenants", title: "Tenant operations", label: "\u79df\u6237\u8fd0\u8425", detail: "\u67e5\u770b\u79df\u6237\u63a5\u5165\u3001\u4f7f\u7528\u8d8b\u52bf\u4e0e\u652f\u6301\u8bb0\u5f55" },
  { key: "services", title: "Service health", label: "\u670d\u52a1\u8fd0\u7ef4", detail: "\u67e5\u770b\u5065\u5eb7\u72b6\u6001\u3001\u544a\u8b66\u548c\u4f9d\u8d56\u670d\u52a1" },
  { key: "deliveries", title: "Provisioning deliveries", label: "\u5f00\u901a\u4e0e\u6295\u9012", detail: "\u6838\u5bf9\u6295\u9012\u3001ACK\u3001\u5931\u8d25\u4e0e\u5bf9\u8d26\u8bb0\u5f55" },
  { key: "audit", title: "Audit log", label: "\u5ba1\u8ba1\u8bb0\u5f55", detail: "\u6309\u64cd\u4f5c\u4eba\u3001\u8303\u56f4\u548c\u65f6\u95f4\u8ffd\u8e2a\u7ba1\u7406\u64cd\u4f5c" },
] as const;

export default function OperationsPreview() {
  const pathname = usePathname();
  const active = pathname.split("/").pop() || "overview";
  const [collapsed, setCollapsed] = useState(false);
  const [gate, setGate] = useState<"workspace" | AdministrationGateState>("workspace");
  const section = sections.find(s => s.key === active) ?? sections[0];
  const base = "/system/frameworks/operations";
  const hrefFor = (key: string) => key === "overview" ? base : `${base}/${key}`;
  const catalog: LauncherCatalog = { shortcuts: [], groups: [{ key: "administration", title: "Product administration", items: sections.map(s => ({ key: s.key, label: s.label, href: hrefFor(s.key), icon: "table", exact: true })) }] };
  return <div className="product-framework operations-preview">
    <ProductHeader workspace homeHref={base} launcherCatalog={catalog}
      search={<ProductHeaderSearch placeholder="Search administration modules" groupLabel="Administration modules" destinations={sections.map(s => ({ label: s.label, keywords: s.title, href: hrefFor(s.key) }))} />}
      assistant={<Button size="icon-default" variant="ghost" className="product-assistant-control" disabled aria-label="Administration AI unavailable" title="Administration AI adapter is not configured"><ProductAiMark /></Button>}
      brandTag={<StatusBadge tone="neutral" icon={false}>ADMIN</StatusBadge>}
      scope={<Popover><PopoverTrigger asChild><ShellScopeButton className="product-scope-trigger" label="Vxtpl / Dev" ariaLabel="Product administration scope: Vxtpl, development" /></PopoverTrigger><ShellPanelContent align="start" className="product-scope-panel"><ShellPanelHeader icon="settings" title="Vxtpl" metaRows={[{ key: "environment", content: "Development" }]} /><ShellPanelSection><ShellPanelRow icon="buildings" label="Scope" value="All authorized tenants" /><ShellPanelRow icon="shield-check" label="Access" value="Design preview only" /></ShellPanelSection></ShellPanelContent></Popover>}
      navigation={<nav className="product-framework-nav" data-header-group="5" aria-label="Product administration navigation">
        {sections.slice(0, 3).map(s => <a key={s.key} href={hrefFor(s.key)} aria-current={active === s.key ? "page" : undefined} >{s.label}</a>)}
      </nav>} />
    <div className="operations-preview-control">
      <StatusBadge tone="info" icon={false}>Local design preview</StatusBadge>
      <label>View <NativeSelect value={gate} onChange={e => setGate(e.target.value as "workspace" | AdministrationGateState)} aria-label="Preview administration access state">
        <option value="workspace">Management workspace</option><option value="anonymous">Employee sign-in</option>
        <option value="denied">Access denied</option><option value="unavailable">Authorization unavailable</option>
      </NativeSelect></label>
    </div>
    {gate === "workspace" ? <div className="operations-layout">
      <ManagementNavigation collapsed={collapsed} onToggleCollapsed={() => setCollapsed(v => !v)}
        storageKeyPrefix="vxtpl-product-operations" pathname={pathname} className="operations-sidebar"
        sections={[
          { title: "\u4ea7\u54c1\u8fd0\u8425", items: sections.slice(0, 2).map(s => ({ href: hrefFor(s.key), label: s.label, icon: s.key === "overview" ? "home" : "buildings" })) },
          { title: "\u670d\u52a1\u4e0e\u5b89\u5168", items: sections.slice(2).map(s => ({ href: hrefFor(s.key), label: s.label, icon: s.key === "services" ? "cpu" : s.key === "deliveries" ? "clipboard" : "shield-check" })) },
        ]} />
      <ProductContent lang="zh-CN">
        <div className="operations-heading"><div><h1>{section.label}</h1><p>{section.detail}</p></div><StatusBadge tone="neutral">Development</StatusBadge></div>
        <div className="operations-metrics">{["\u6d3b\u8dc3\u79df\u6237", "\u5f85\u5904\u7406\u544a\u8b66", "\u6295\u9012\u5f02\u5e38", "\u4eca\u65e5\u8c03\u7528"].map(label => <Card key={label} className="gap-md p-lg"><p>{label}</p><strong>{"\u2014"}</strong><small>{"\u7b49\u5f85\u6388\u6743\u6570\u636e\u6e90"}</small></Card>)}</div>
        <Card className="operations-data"><div className="operations-heading"><h2>{section.label}</h2><Button variant="outline" disabled>Export</Button></div>
          <div className="operations-empty"><Icon name={active === "services" ? "cpu" : "table"} size="lg" /><h3>{"\u5c1a\u672a\u63a5\u5165\u4ea7\u54c1\u7ba1\u7406\u6570\u636e"}</h3><p>{"\u672c\u9875\u4e3a\u7ba1\u7406\u7aef\u8bbe\u8ba1\u9884\u89c8\u3002\u771f\u5b9e\u6570\u636e\u7531\u4ea7\u54c1\u7ba1\u7406\u6743\u9650\u4e0b\u7684\u670d\u52a1\u7aef\u63a5\u53e3\u63d0\u4f9b\u3002"}</p></div>
        </Card>
      </ProductContent>
    </div> : <ProductContent lang="zh-CN"><div className="operations-gate">
      <AdministrationGate productName="Vxtpl Administration" locale="zh-CN" state={gate}
        actions={[{ labels: ["\u8fd4\u56de\u8bbe\u8ba1\u9884\u89c8", "Return to design preview"], onClick: () => setGate("workspace") }]} />
      <p className="text-body-small">Presentation only. This control does not authenticate or grant administration access.</p>
    </div></ProductContent>}

  </div>;
}
