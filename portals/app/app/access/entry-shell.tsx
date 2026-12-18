/**
 * Shared public chrome for the landing and gate pages.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Layout
 * @author AI-Generated
 * @date 2026-11-25
 */

"use client";

import { BRAND } from "@vxtpl/shared/brand";
import type { WorkspaceEntryMode } from "../auth/lib/workspace-session";
import { ShellLocaleSwitcher } from "../ds";
import { ProductFooter, ProductHeader } from "../framework/product-chrome";
import { productLocales, useProductPreferences } from "../framework/product-preferences";
import type { GateFailure } from "./destination";
import { ProductGate } from "./product-gate";
import entryScene from "./public-entry-scene.svg";

export function EntryShell({ destination, entryMode, failure, landing = false }: {
  destination: string;
  entryMode: WorkspaceEntryMode;
  failure?: GateFailure;
  landing?: boolean;
}) {
  const { locale, setLocale } = useProductPreferences();
  const zh = locale === "zh-CN";
  return (
    <div className="product-framework product-public-shell">
      <div className="vx-entry-scene" aria-hidden="true">
        <svg viewBox="0 -160 1600 1000" preserveAspectRatio="xMidYMid slice">
          <use href={entryScene.src + "#entry-scene"} />
          <use className="vx-entry-scene-flow" href={entryScene.src + "#entry-route"} />
        </svg>
      </div>
      <ProductHeader entryLocaleControl={
        <ShellLocaleSwitcher
          currentLocale={locale}
          options={[...productLocales]}
          panelLabel={zh ? "\u8bed\u8a00\u9009\u62e9" : "Language"}
          buttonLabel={zh ? "\u5207\u6362\u8bed\u8a00" : "Change language"}
          buttonClassName="product-display-control"
          onLocaleChange={value => { if (value === "zh-CN" || value === "en-US") setLocale(value); }}
        />
      } />
      <ProductGate productName={BRAND.displayName} destination={destination} entryMode={entryMode} failure={failure} locale={locale} landing={landing} />
      <ProductFooter locale={locale} />
    </div>
  );
}
