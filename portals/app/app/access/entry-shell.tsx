"use client";

import { PublicEntryPage } from "@vxturestudio/app-framework/gates/react";
import { productExperience, productGateHref } from "../framework/product-experience";
import type { GateFailure } from "./destination";
import { ProductGate } from "./product-gate";
import { usePublicEntryChrome } from "./public-entry-chrome";
import "@vxturestudio/app-framework/styles/gates.css";

export function EntryShell({ destination, failure, landing = false }: {
  destination: string;
  failure?: GateFailure;
  landing?: boolean;
}) {
  const chrome = usePublicEntryChrome("customer");
  const zh = chrome.locale === "zh-CN";
  const positioning = zh ? "统一工作空间" : "Unified workspace";

  if (landing) {
    const example = productExperience.example?.label;
    return (
      <PublicEntryPage
        {...chrome}
        plane="customer"
        title={chrome.productName}
        hint={zh
          ? `开始工作、继续对话${example ? `，或进入 ${example}` : ""}。`
          : `Start work or continue a conversation.${example ? ` Open ${example} to try the example.` : ""}`}
        positioning={positioning}
        enterHref={productGateHref(destination)}
        enterLabel={zh ? "进入工作空间" : "Open workspace"}
        descriptionSecondary="Your work, connected"
      />
    );
  }

  return <ProductGate key={JSON.stringify([destination, failure])}
    chrome={chrome} destination={destination} failure={failure} positioning={positioning} />;
}
