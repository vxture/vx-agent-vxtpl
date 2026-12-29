"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createWorkforceSessionClient } from "@vxturestudio/app-framework/client";
import { signInFailure } from "@vxturestudio/app-framework/contracts";
import type { SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import type { WorkforceGateState } from "@vxturestudio/app-framework/gates";
import { GatePage } from "@vxturestudio/app-framework/gates/react";
import { usePublicEntryChrome } from "../access/public-entry-chrome";
import { ProductApplicationShell, shellSession } from "../framework/product-shell";
import { workforceNavigation } from "../framework/product-experience";
import "@vxturestudio/app-framework/styles/gates.css";

export function OperationsEntry({ gate, destination = "/operations", children }: {
  gate: WorkforceGateState | null;
  destination?: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const query = useSearchParams();
  const chrome = usePublicEntryChrome("workforce");

  if (gate !== null) {
    const failure = gate === "signin" ? signInFailure(query.get("result")) : undefined;
    return <GatePage {...chrome} selection={{ plane: "workforce", state: failure ?? gate }}
      routes={{ signin: workforceNavigation.signInHref(destination) }}
      positioning="YOUR WORK, CONNECTED" onRecheck={() => {
        if (failure) router.replace(workforceNavigation.destination(destination));
        else router.refresh();
      }} />;
  }

  return <OperationsShell>{children}</OperationsShell>;
}

function OperationsShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<SessionSnapshot>(() => shellSession("workforce", "loading"));

  useEffect(() => {
    const session = createWorkforceSessionClient();
    let mounted = true;
    const update = () => {
      const next = session.current();
      if (!mounted || !next || next.plane !== "workforce") return;
      setSnapshot(next);
      if (next.status === "anonymous") router.refresh();
    };
    const unsubscribe = session.subscribe(update);
    void session.read().then(update).catch(() => {
      if (mounted) setSnapshot(shellSession("workforce", "unavailable"));
    });
    return () => {
      mounted = false;
      unsubscribe();
      session.dispose();
    };
  }, [router]);

  return <ProductApplicationShell snapshot={snapshot}>{children}</ProductApplicationShell>;
}
