"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createWorkforceSessionClient } from "@vxturestudio/app-framework/client";
import type { WorkforceGateState } from "@vxturestudio/app-framework/gates";
import { GatePage } from "@vxturestudio/app-framework/gates/react";
import { usePublicEntryChrome } from "../access/public-entry-chrome";
import { ProductAccountMenu } from "../framework/product-account-menu";
import { ProductHeader } from "../framework/product-chrome";
import { ProductContent } from "../framework/product-content";
import { ButtonLink, ViewHeader } from "../ds";

export function OperationsEntry({ gate, destination = "/operations", children }: {
  gate: WorkforceGateState | null;
  destination?: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const chrome = usePublicEntryChrome("workforce");

  if (gate !== null) {
    return <GatePage {...chrome} selection={{ plane: "workforce", state: gate }}
      routes={{ signin: `/operations/auth/login?returnTo=${encodeURIComponent(destination)}` }}
      positioning="YOUR WORK, CONNECTED" onRecheck={() => {
        if (new URLSearchParams(window.location.search).get("result") === "unavailable") router.replace(destination);
        else router.refresh();
      }} />;
  }

  return (
    <div className="product-framework" data-plane="workforce">
      <ProductHeader plane="workforce" account={<OperationsAccount />} />
      <ProductContent>
        {children ?? <ViewHeader title="产品运营" description="已通过当前产品的工作人员准入验证。"
          action={<ButtonLink href="/operations/integration">平台接入</ButtonLink>} />}
      </ProductContent>
    </div>
  );
}

function OperationsAccount() {
  const router = useRouter();
  const [name, setName] = useState("运营账号");

  useEffect(() => {
    const session = createWorkforceSessionClient();
    let mounted = true;
    const unsubscribe = session.subscribe(() => {
      if (session.current()?.status === "anonymous") {
        setName("运营账号");
        router.refresh();
      }
    });
    void session.read().then((snapshot) => {
      if (!mounted) return;
      if (snapshot.status === "authenticated" && snapshot.person) setName(snapshot.person.displayName);
      if (snapshot.status === "anonymous") router.refresh();
    }).catch(() => { /* The server still checks operations authorization. */ });
    return () => {
      mounted = false;
      unsubscribe();
      session.dispose();
    };
  }, [router]);

  return <ProductAccountMenu user={{ displayName: name }} signOut="/operations/auth/logout" />;
}
