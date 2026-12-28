"use client";

import { useRouter } from "next/navigation";
import { ProductHelpPage, type ProductHelpTopic } from "@vxturestudio/app-framework/pages/react";
import { operationsHref } from "../catalog";

const topics: readonly ProductHelpTopic[] = [
  {
    id: "workforce-access",
    title: "\u67e5\u770b\u8fd0\u8425\u6743\u9650",
    category: "\u8fd0\u8425\u5de5\u4f5c\u533a",
    paragraphs: ["\u6253\u5f00\u8fd0\u8425\u6743\u9650\uff0c\u67e5\u770b\u4ea7\u54c1\u7684\u8fd0\u8425\u6210\u5458\u3001\u89d2\u8272\u548c\u6388\u6743\u72b6\u6001\u3002"],
    actions: [{ label: "\u8fd0\u8425\u6743\u9650", href: operationsHref("permissions") }],
  },
  {
    id: "platform-integration",
    title: "\u68c0\u67e5\u5e73\u53f0\u63a5\u5165",
    category: "\u8fd0\u884c\u4e0e\u63a5\u5165",
    paragraphs: ["\u6253\u5f00\u5e73\u53f0\u63a5\u5165\uff0c\u67e5\u770b\u5f53\u524d\u63a5\u5165\u72b6\u6001\u3001\u9a8c\u8bc1\u7ed3\u679c\u548c\u56de\u6267\u3002"],
    actions: [{ label: "\u5e73\u53f0\u63a5\u5165", href: operationsHref("integration") }],
  },
];

export function OperationsHelp() {
  const router = useRouter();
  return <ProductHelpPage topics={topics} onNavigate={href => router.push(href)} />;
}
