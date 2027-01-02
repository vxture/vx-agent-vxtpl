"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@vxture/design-system";

export function RefreshActivity() {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  return <Button variant="outline" disabled={refreshing} onClick={() => startTransition(() => router.refresh())}>
    {refreshing ? "正在刷新" : "刷新活动"}
  </Button>;
}
