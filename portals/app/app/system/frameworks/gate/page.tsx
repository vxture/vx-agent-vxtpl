"use client";
import { useState } from "react";
import { ProductHeader, ProductFooter } from "../../../framework/product-chrome";
import { ProductContent } from "../../../framework/product-content";
import { EntryCard } from "../../../access/entry-card";
import { entryText, type EntryStatus } from "../../../access/entry-copy";
import { RecoveryDialog } from "../../../access/recovery-dialog";
import { entryActionsFor } from "../../../access/entry-policy";

/** Controlled presentation only; never changes or bypasses access decisions. */
export default function GateStateVerification() {
  const [status, setStatus] = useState<EntryStatus>("signin");
  const [locale, setLocale] = useState<"en-US" | "zh-CN">("en-US");
  const [overlay, setOverlay] = useState(false);
  const actions = status === "signin" || status === "recover"
    ? [{ labels: ["预览登录", "Preview sign-in"] as const, onClick: () => {} }]
    : entryActionsFor(status, { labels: ["重新检查", "Check again"], onClick: () => {} }, "/system/frameworks/gate");
  const identity = ["signin", "recover", "checking", "unconfigured"].includes(status) ? undefined
    : { displayName: "示例成员", activeOrgName: "示例组织", activeWorkspaceName: "默认工作空间" };
  return <div className="product-framework product-public-shell"><ProductHeader />
    <ProductContent><p>Local gate presentation fixture. No authentication or permission change.</p>
      <div className="flex flex-wrap gap-md">
        <button type="button" onClick={() => setOverlay(!overlay)}>恢复覆盖层</button>
        <label>Gate state <select aria-label="Gate state" value={status} onChange={e => setStatus(e.currentTarget.value as EntryStatus)}>
          {Object.keys(entryText).map(state => <option key={state}>{state}</option>)}
        </select></label>
        <label>Language <select aria-label="Gate language" value={locale} onChange={e => setLocale(e.currentTarget.value as typeof locale)}><option value="en-US">English</option><option value="zh-CN">Chinese</option></select></label>
      </div>
      <EntryCard productName="Vxtpl" status={status} locale={locale} actions={actions} identity={identity} />
      {overlay && <><button type="button" onClick={() => setOverlay(false)}>关闭预览覆盖层</button><RecoveryDialog status={status} actions={[...actions, { labels: ["关闭预览", "Close preview"], onClick: () => setOverlay(false) }]} identity={identity} /></>}
    </ProductContent><ProductFooter locale={locale} />
  </div>;
}
