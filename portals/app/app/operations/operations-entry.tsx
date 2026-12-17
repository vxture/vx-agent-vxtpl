"use client";

import { useRouter } from "next/navigation";
import { BRAND } from "@vxtpl/shared/brand";
import type { WorkforceGateState } from "@vxturestudio/app-framework/gates";
import { GatePage, PublicEntryShell } from "@vxturestudio/app-framework/gates/react";
import { Button, Card, CardContent, CardHeader } from "../ds";

const legalLinks = [
  { label: "服务条款", href: "https://vxture.com/zh-CN/legal/terms" },
  { label: "隐私政策", href: "https://vxture.com/zh-CN/legal/privacy" },
  { label: "版权声明", href: "https://vxture.com/zh-CN/legal/copyright" },
];

export function OperationsEntry({ gate }: { gate: WorkforceGateState | null }) {
  const router = useRouter();
  const chrome = {
    productName: BRAND.displayName,
    brandHref: "/operations",
    logoSrc: "/logo.svg",
    locale: "zh-CN" as const,
    copyright: `© ${new Date().getUTCFullYear()} VXTURE · RUYIN`,
    legalLinks,
  };

  if (gate !== null) {
    return <GatePage {...chrome} selection={{ plane: "workforce", state: gate }} onRecheck={() => router.refresh()} />;
  }

  return (
    <PublicEntryShell {...chrome} plane="workforce">
      <main className="vxf-gate-main">
        <div className="vxf-gate-inner">
          <Card>
            <CardHeader>
              <h1 className="text-heading-lg">产品运营</h1>
              <p className="text-body text-muted-foreground">已通过当前产品的工作人员准入验证。</p>
            </CardHeader>
            <CardContent>
              <form action="/operations/auth/logout" method="post">
                <Button type="submit" variant="outline">退出运营账号</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </PublicEntryShell>
  );
}
