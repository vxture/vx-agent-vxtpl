"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import { AuxiliaryHost } from "@vxturestudio/app-framework/auxiliary/react";
import "@vxturestudio/app-framework/styles/auxiliary.css";
import { Banner, Button, ShellIconButton, ShellPanelToolbar, Stack } from "@vxture/design-system";
import { ProductApplicationShell, shellSession, type ShellTier } from "../framework/product-shell";
import { openAssistantQuery, productRoutes } from "../framework/product-experience";
import { productShellRoute } from "../framework/product-shell-routes";
import type { LauncherRecommendations } from "../operations/launcher-settings";
import { ProductSession, useProductSession, type ProductSessionState } from "../session-control";
import { DurableAssistantCanvas, DurableAssistantPanel, useDurableAssistant } from "./durable-assistant";
import { ChatWorkspaceAccess, type WorkspaceAccess } from "./workspace-access";

const localShellSnapshot = {
  schemaVersion: 1,
  plane: "customer",
  status: "authenticated",
  scopeKey: "development",
  person: { displayName: "本地体验账号" },
  workspace: { organizationName: null, organizationShortName: null, workspaceName: "本地工作空间" },
} satisfies SessionSnapshot;

export function AssistantFrame({ children, developerPreview, localWorkspace, initialSession, initialTier, recommendation }: {
  children: ReactNode;
  developerPreview?: boolean;
  localWorkspace?: { tier: string | null } | null;
  initialSession?: ProductSessionState;
  initialTier?: ShellTier;
  recommendation?: LauncherRecommendations;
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
  // Keep the frame mounted when the assistant first opens.
  return <ChatWorkspaceAccess enabled={started || show} showRecovery={show}
    onRecoveryDismiss={standalone ? undefined : () => setOpen(false)}>
    {workspace => <ProductSession key={initialSession?.shellSnapshot?.scopeKey} revision={workspace.revision} initialSession={initialSession}>
      <AssistantSurface access={workspace} standalone={standalone} enabled={started || show} developerPreview={developerPreview}
        localWorkspace={localWorkspace} initialTier={initialTier} recommendation={recommendation}
        returnTo={returnTo} open={show}
        onOpenChange={next => { setOpen(next); if (next) setStarted(true); }}>
        {children}
      </AssistantSurface>
    </ProductSession>}
  </ChatWorkspaceAccess>;
}

function AssistantSurface({ access, children, standalone, enabled, returnTo, open, onOpenChange, developerPreview, localWorkspace, initialTier, recommendation }: {
  access: WorkspaceAccess;
  children: ReactNode;
  standalone: boolean;
  enabled: boolean;
  returnTo: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  developerPreview?: boolean;
  localWorkspace?: { tier: string | null } | null;
  initialTier?: ShellTier;
  recommendation?: LauncherRecommendations;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [wide, setWide] = useState(false);
  const session = useProductSession();
  const { blocked, checking, context, onAccessFailure } = access;
  const durable = useDurableAssistant(context, blocked, enabled, onAccessFailure);
  const snapshot = session?.shellSnapshot ?? (localWorkspace ? localShellSnapshot : shellSession("customer", session ? "anonymous" : "loading"));
  const workspaceName = snapshot.plane === "customer" ? snapshot.workspace?.workspaceName : null;
  const businessPath = standalone ? new URL(returnTo, "https://product.invalid").pathname : pathname;
  const business = productShellRoute("customer", businessPath, developerPreview);
  const pageOwnsRightPanel = business.page.id === "consultation" || business.page.id === "framework-three-pane";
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
      developerPreview={developerPreview} initialTier={initialTier} recommendation={recommendation}
      assistant={{ open, onOpenChange: next => {
        if (standalone) goBack();
        else onOpenChange(next);
      } }}>
      <AuxiliaryHost open={open} presentation={standalone ? "page" : pageOwnsRightPanel ? "drawer" : "dock"} width={wide ? "wide" : "narrow"}
        title={assistantTitle} description="当前工作空间的助手对话" closeLabel="收起小影" showHeading={false}
        onOpenChange={onOpenChange}
        content={durable.loaded && context ? (
          <DurableAssistantPanel session={durable.loaded.session} transport={durable.loaded.transport}
            context={context} contextLabel={contextLabel} title={assistantTitle} actions={actions} open={open}
            onClose={standalone ? undefined : () => onOpenChange(false)} onRetry={durable.retry} />
        ) : (
          <Stack gap="md" className="p-lg">
            <ShellPanelToolbar variant="conversation" title={assistantTitle} actions={actions} />
            {durable.failed ? <>
              <Banner tone="warning" title="协作服务暂时不可用" />
              <Button variant="outline" onClick={context?.assistantScope ? durable.retry : access.retryContext}>重新检查</Button>
            </> : (checking || !blocked) && <p role="status" className="text-body-small text-muted-foreground">正在连接小影</p>}
          </Stack>
        )}
        pageWorkspace={standalone ? {
          title, panelLabel: assistantTitle, switchLabel: "协作视图",
          header: <ShellPanelToolbar variant="workspace" title={title}
            actions={<Button variant="ghost" size="sm" onClick={goBack}>返回业务</Button>} />,
          content: durable.loaded ? <DurableAssistantCanvas session={durable.loaded.session} contextLabel={contextLabel} /> : null,
        } : undefined}>
        {children}
      </AuxiliaryHost>
    </ProductApplicationShell>
  );
}
