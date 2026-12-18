"use client";

import Link from "next/link";
import * as React from "react";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Popover, PopoverTrigger, ShellIconButton, ShellPanelContent, ShellPanelRow, ShellPanelSection } from "../ds";
import { useProductPreferences } from "./product-preferences";
import { currentLauncherKey, getProductLauncher, type LauncherCatalog, type LauncherDestination } from "./product-launcher-model";
import "./product-launcher.css";

const CurrentLauncherLink = React.forwardRef<HTMLAnchorElement, React.ComponentProps<typeof Link>>(
  function CurrentLauncherLink(props, ref) {
    return <Link {...props} ref={ref} aria-current="page" />;
  },
);

/** Reusable navigation composition; products supply an authorized catalog. */
export function LauncherContents({ catalog, pathname, label, onNavigate }: {
  readonly catalog: LauncherCatalog;
  readonly pathname: string;
  readonly label: string;
  readonly onNavigate: () => void;
}) {
  const active = currentLauncherKey(catalog, pathname);
  function row(item: LauncherDestination, shortcut = false) {
    return (
      <div key={item.key} data-launcher-current={active === item.key || undefined}>
        <ShellPanelRow icon={item.icon} label={item.label} description={item.description}
          href={item.href} newTab={item.newTab} linkComponent={active === item.key ? CurrentLauncherLink : Link}
          active={active === item.key} disabled={item.disabled} chevron={!shortcut}
          onClick={onNavigate} />
      </div>
    );
  }
  return (
    <nav aria-label={label}>
      {catalog.shortcuts.length > 0 && (
        <div className="product-launcher-shortcuts product-launcher-grid">
          {catalog.shortcuts.map(item => row(item, true))}
        </div>
      )}
      <div className="product-launcher-grid">
        {catalog.groups.filter(group => group.items.length > 0).map(group => (
          <ShellPanelSection key={group.key} title={group.title} divided={false} className="product-launcher-group">
            {group.items.map(item => row(item))}
          </ShellPanelSection>
        ))}
      </div>
    </nav>
  );
}

export function ProductLauncher({ catalog: suppliedCatalog }: { catalog?: LauncherCatalog } = {}) {
  const pathname = usePathname();
  const { locale } = useProductPreferences();
  const label = locale === "zh-CN" ? "\u529f\u80fd Launcher" : "Feature launcher";
  const catalog = suppliedCatalog ?? getProductLauncher(locale, process.env.NODE_ENV === "development");
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  useEffect(() => setOpenPath(null), [pathname]);
  return (
    <Popover open={open} onOpenChange={value => setOpenPath(value ? pathname : null)}>
      <PopoverTrigger asChild>
        <ShellIconButton icon="app-grid" iconClassName="size-icon-lg" label={label} active={open}
          className="product-launcher-trigger" aria-expanded={open} aria-controls={panelId} />
      </PopoverTrigger>
      <ShellPanelContent id={panelId} ref={panel} align="start" sideOffset={8} collisionPadding={16}
        className="product-launcher-panel w-page-md" aria-label={label}
        onOpenAutoFocus={event => {
          event.preventDefault();
          const current = panel.current?.querySelector<HTMLAnchorElement>("[data-launcher-current] a");
          (current ?? panel.current?.querySelector<HTMLAnchorElement>("a[href]"))?.focus();
        }}>
        <LauncherContents catalog={catalog} pathname={pathname} label={label}
          onNavigate={() => setOpenPath(null)} />
      </ShellPanelContent>
    </Popover>
  );
}
