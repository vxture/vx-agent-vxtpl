import { ProductAiMark } from "./product-ai-mark";
/**
 * Shared product header and legal footer.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Component
 * @author AI-Generated
 * @date 2026-11-25
 */

import type { ReactNode } from "react";
import type { EntryLocale } from "../access/entry-copy";
import { Button, Icon, ShellFullscreenToggle, ShellHeader, ShellIconGroup, ShellLegalFooter } from "../ds";
import { ProductBrand } from "./product-brand";
import { ProductSession, SessionControl, SessionScope } from "../session-control";
import { ProductHeaderSearch } from "./product-header-search";
import { ProductNavigation } from "./product-navigation";
import { ProductLauncher } from "./product-launcher";
import type { LauncherCatalog } from "./product-launcher-model";
import { ThemeControl } from "./theme-control";
import { productRoutes } from "./product-experience";
import "./product-framework.css";

export function ProductHeaderFrame({
  leading,
  navigation,
  tools,
  variant = "public",
  launcherCatalog,
}: {
  leading: ReactNode;
  navigation?: ReactNode;
  tools: ReactNode;
  variant?: "public" | "workspace" | "canvas";
  launcherCatalog?: LauncherCatalog;
}) {
  const identity = <div className="product-framework-leading">{leading}</div>;
  const controls = <div className="product-framework-tools">{tools}</div>;
  if (variant === "public") {
    return <ShellHeader height="xl" className="product-framework-header product-public-header" leading={identity} trailing={controls} />;
  }
  return (
    <header className="product-framework-header" data-variant={variant}>
      <div className="product-header-group" data-header-group="1"><ProductLauncher catalog={launcherCatalog} /></div>
      {identity}
      {navigation}
      {controls}
    </header>
  );
}

export function ProductHeader({ workspace = false, actions, assistant, entryLocaleControl, sessionRevision, navigation, scope, brandTag, launcherCatalog, search, homeHref }: {
  workspace?: boolean;
  actions?: ReactNode;
  assistant?: ReactNode;
  entryLocaleControl?: ReactNode;
  sessionRevision?: number;
  navigation?: ReactNode;
  scope?: ReactNode;
  brandTag?: ReactNode;
  launcherCatalog?: LauncherCatalog;
  search?: ReactNode;
  homeHref?: string;
}) {
  const header = (
    <ProductHeaderFrame
      variant={workspace ? "workspace" : "public"}
      launcherCatalog={launcherCatalog}
      leading={
        <>
          {!workspace && (
            <>
              <a className="product-public-platform" href="https://vxture.com" target="_blank" rel="noopener noreferrer">
                <img src="/platform-mark.svg" alt="" width={24} height={24} />
                <span className="product-brand-text">Ruyin</span>
              </a>
              <span className="product-public-brand-divider" aria-hidden="true" />
            </>
          )}
          <ProductBrand href={homeHref ?? (workspace ? productRoutes.home : productRoutes.landing)} authenticated={workspace} tag={brandTag} />
          {workspace && <><span className="product-header-divider" data-header-group="3" aria-hidden="true" />
            <div className="product-header-group product-header-tenant" data-header-group="4">{scope ?? <SessionScope />}</div></>}
        </>
      }
      navigation={workspace && (navigation ?? <ProductNavigation />)}
      tools={
        <>
          {workspace && <div className="product-header-group product-header-search-group" data-header-group="6">{search ?? <ProductHeaderSearch />}</div>}
          {workspace && <div className="product-header-group" data-header-group="7">{assistant ||
            <Button asChild size="icon-default" variant="ghost" className="product-assistant-control"><a href={productRoutes.chat} aria-label="AI assistant"><ProductAiMark animated /></a></Button>}
          </div>}
          <div className="product-header-group" data-header-group="8"><ShellIconGroup label="Display controls" className="product-display-controls">
            {actions}
            <ThemeControl />
            {entryLocaleControl}
            <ShellFullscreenToggle
              targetId="product"
              className="product-display-control"
              enterLabel="Enter fullscreen"
              exitLabel="Exit fullscreen"
            />
            {entryLocaleControl && (
              <Button asChild size="icon-default" variant="ghost" className="product-display-control">
                <a href="https://vxture.com" target="_blank" rel="noopener noreferrer" aria-label="Vxture platform homepage">
                  <Icon name="home" size="sm" aria-hidden="true" />
                </a>
              </Button>
            )}
          </ShellIconGroup></div>
          {workspace && <div className="product-header-group" data-header-group="9"><SessionControl /></div>}
        </>
      }
    />
  );
  return workspace ? <ProductSession key={sessionRevision}>{header}</ProductSession> : header;
}

const LEGAL_LINKS = [
  { label: "Terms of service", href: "https://vxture.com/zh-CN/legal/terms" },
  { label: "Privacy policy", href: "https://vxture.com/zh-CN/legal/privacy" },
  { label: "Copyright notice", href: "https://vxture.com/zh-CN/legal/copyright" },
];

export function ProductFooter({ locale = "zh-CN" }: { locale?: EntryLocale } = {}) {
  const zh = locale === "zh-CN";
  return (
    <ShellLegalFooter
      className="product-framework-footer"
      innerClassName="product-framework-footer-inner"
      legalLabel={zh ? "\u6cd5\u5f8b\u4fe1\u606f" : "Legal"}
      links={zh ? LEGAL_LINKS.map((link, i) => ({
        ...link,
        label: ["\u670d\u52a1\u6761\u6b3e", "\u9690\u79c1\u653f\u7b56", "\u7248\u6743\u58f0\u660e"][i],
      })) : LEGAL_LINKS}
      copyright={`\u00a9 ${new Date().getUTCFullYear()} VXTURE \u00b7 RUYIN`}
    />
  );
}
