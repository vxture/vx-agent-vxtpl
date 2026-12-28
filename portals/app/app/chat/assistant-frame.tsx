"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import { AuxiliaryHost } from "@vxturestudio/app-framework/auxiliary/react";
import "@vxturestudio/app-framework/styles/auxiliary.css";
import { Banner, Button, EmptyState, ShellIconButton, ShellPanelToolbar, Stack } from "../ds";
import { ProductApplicationShell, shellSession } from "../framework/product-shell";
import { openAssistantQuery, productRoutes } from "../framework/product-experience";
import { productShellRoute } from "../framework/product-shell-routes";
import { ProductSession, useProductSession } from "../session-control";
import { DurableAssistantCanvas, DurableAssistantPanel, useDurableAssistant } from "./durable-assistant";
import { ChatWorkspaceAccess, type WorkspaceAccess } from "./workspace-access";

type AssistantAccess = Pick<WorkspaceAccess, "context" | "blocked" | "onAccessFailure">;

const localShellSnapshot = {
  schemaVersion: 1,
  plane: "customer",
  status: "authenticated",
  scopeKey: "development",
  person: { displayName: "本地体验账号" },
  workspace: { organizationName: null, organizationShortName: null, workspaceName: "本地工作空间" },
} satisfies SessionSnapshot;

export function AssistantFrame({ children, access, renderOverlay, sessionRevision, developerPreview, localWorkspace }: {
  children: ReactNode | ((open: boolean) => ReactNode);
  access?: AssistantAccess;
  renderOverlay?: (open: boolean) => ReactNode;
  sessionRevision?: number;
  developerPreview?: boolean;
  localWorkspace?: { tier: string | null } | null;
}) {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const pathname = usePathname();
  const query = useSearchParams();
  const standalone = pathname === productRoutes.assistant;
  const lastBusiness = useRef<string>(productRoutes.home);
  const [returnTo, setReturnTo] = useState<string>(productRoutes.home);

  useEffect(() => {
    if (standalone) {
      setStarted(true);
      setReturnTo(lastBusiness.current);
      return;
    }

    // Consume the URL command once. The router snapshot may still include the
    // parameter after history replacement, so only the live URL can request it.
    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.get(openAssistantQuery) === "open") {
      currentUrl.searchParams.delete(openAssistantQuery);
      window.history.replaceState(null, "", currentUrl.pathname + currentUrl.search + currentUrl.hash);
      setOpen(true);
      setStarted(true);
    }
    lastBusiness.current = currentUrl.pathname + currentUrl.search + currentUrl.hash;
  }, [pathname, query, standalone]);

  const show = standalone || open;
  const render = (workspace?: AssistantAccess) => (
    <ProductSession revision={sessionRevision}>
      <AssistantSurface access={workspace} standalone={standalone} enabled={started || show} developerPreview={developerPreview}
        localWorkspace={localWorkspace}
        returnTo={returnTo} open={show} overlay={renderOverlay?.(show)}
        onOpenChange={next => { setOpen(next); if (next) setStarted(true); }}>
        {typeof children === "function" ? children(show) : children}
      </AssistantSurface>
    </ProductSession>
  );
  // Keep the frame mounted on first open, including its primary content.
  if (access) return render(access);
  return <ChatWorkspaceAccess enabled={started || show} showRecovery={show}
    onRecoveryDismiss={standalone ? undefined : () => setOpen(false)}>{render}</ChatWorkspaceAccess>;
}

function AssistantSurface({ access, children, standalone, enabled, returnTo, open, onOpenChange, overlay, developerPreview, localWorkspace }: {
  access?: AssistantAccess;
  children: ReactNode;
  standalone: boolean;
  enabled: boolean;
  returnTo: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  overlay?: ReactNode;
  developerPreview?: boolean;
  localWorkspace?: { tier: string | null } | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [wide, setWide] = useState(false);
  const session = useProductSession();
  const blocked = access?.blocked ?? true;
  const context = access?.context;
  const durable = useDurableAssistant(context, blocked, enabled, access?.onAccessFailure);
  const snapshot = session?.shellSnapshot ?? (localWorkspace ? localShellSnapshot : shellSession("customer", session ? "anonymous" : "loading"));
  const workspaceName = snapshot.plane === "customer" ? snapshot.workspace?.workspaceName : null;
  const businessPath = standalone ? new URL(returnTo, "https://product.invalid").pathname : pathname;
  const business = productShellRoute("customer", businessPath, developerPreview);
  const pageLabel = business.page.id === "work-record" ? "\u5de5\u4f5c\u8be6\u60c5" : ("label" in business.page ? business.page.label : undefined);
  const contextLabel = [workspaceName || "\u5f53\u524d\u5de5\u4f5c\u7a7a\u95f4", pageLabel].filter(Boolean).join(" \u00b7 ");
  const title = "\u534f\u4f5c\u7a7a\u95f4";
  const assistantTitle = standalone ? "超级小影" : "小影";
  const goBack = () => {
    router.push(returnTo);
  };

  const actions = <>
    <ShellIconButton icon="arrow-left-right" label={wide ? "\u5207\u6362\u7a84\u5e45" : "\u5207\u6362\u5bbd\u5e45"}
      onClick={() => setWide(!wide)} />
    {!standalone && <ShellIconButton icon="workspace" label={"\u6253\u5f00\u8d85\u7ea7\u5c0f\u5f71"}
      onClick={() => router.push(productRoutes.assistant)} />}
    {!standalone && <ShellIconButton icon="x" label="关闭对话面板" onClick={() => onOpenChange(false)} />}
  </>;

  return (
    <ProductApplicationShell snapshot={snapshot} accountUser={session?.user} sampleAccount={snapshot === localShellSnapshot ? localWorkspace ?? null : null}
      developerPreview={developerPreview}
      assistant={{ open, onOpenChange: next => {
        if (standalone) goBack();
        else onOpenChange(next);
      } }}>
      {overlay}
      <AuxiliaryHost open={open} presentation={standalone ? "page" : "dock"} width={wide ? "wide" : "narrow"}
        title={assistantTitle} description="当前工作空间的助手对话" closeLabel="收起小影" showHeading={false}
        onOpenChange={onOpenChange}
        content={durable.loaded && context ? (
          <DurableAssistantPanel session={durable.loaded.session} transport={durable.loaded.transport}
            context={context} contextLabel={contextLabel} title={assistantTitle} actions={actions} onRetry={durable.retry} />
        ) : (
          <Stack gap="md" className="p-lg">
            <ShellPanelToolbar variant="conversation" title={assistantTitle} actions={actions} />
            {durable.failed ? <>
              <Banner tone="warning" title="协作服务暂时不可用" />
              <Button variant="outline" onClick={durable.retry}>重新检查</Button>
            </> : <Banner title={blocked ? "当前工作空间无法使用助手" : "正在读取协作记录"} />}
          </Stack>
        )}
        pageWorkspace={standalone ? {
          title, panelLabel: assistantTitle, switchLabel: "协作视图",
          header: <ShellPanelToolbar variant="workspace" title={title}
            actions={<Button variant="ghost" size="sm" onClick={goBack}>返回业务</Button>} />,
          content: durable.loaded ? <DurableAssistantCanvas session={durable.loaded.session} contextLabel={contextLabel} /> : <EmptyState variant="inline" icon="clipboard" title="等待协作任务"
            description="从对话开始，在这里查看进展与成果。" />,
        } : undefined}>
        {children}
      </AuxiliaryHost>
    </ProductApplicationShell>
  );
}
