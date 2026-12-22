"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { ProductActivityPage, type ProductActivityItem } from "@vxturestudio/app-framework/pages/react";

export function ActivityFeed({ items }: { items: readonly ProductActivityItem[] }) {
  const router = useRouter();
  const adapter = useMemo(() => ({
    async read(signal: AbortSignal) {
      signal.throwIfAborted();
      return items;
    },
  }), [items]);
  return <ProductActivityPage adapter={adapter} onNavigate={href => router.push(href)} />;
}
