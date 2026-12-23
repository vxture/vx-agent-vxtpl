"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import { AuxiliaryHost } from "@vxturestudio/app-framework/auxiliary/react";
import "@vxturestudio/app-framework/styles/auxiliary.css";
import { Banner, Button, ButtonLink, EmptyState, ShellIconButton, ShellPanelToolbar, Stack } from "../ds";
import { ProductApplicationShell, shellSession } from "../framework/product-shell";
import { productRoutes } from "../framework/product-experience";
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
  localWorkspace?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const pathname = usePathname();
  const standalone = pathname === productRoutes.assistant || pathname === productRoutes.chat;
  const lastBusiness = useRef<string>(productRoutes.home);
  const [returnTo, setReturnTo] = useState<string>(productRoutes.home);

  useEffect(() => {
    if (standalone) {
      setStarted(true);
      const from = new URLSearchParams(location.search).get("from");
      setReturnTo(from === "verification" ? productRoutes.chatVerification
        : from === "chat" ? productRoutes.chat : lastBusiness.current);
    } else {
      lastBusiness.current = pathname;
    }
  }, [pathname, standalone]);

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
  localWorkspace?: boolean;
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
  const contextLabel = workspaceName || "当前工作空间";
  const workbench = pathname === productRoutes.chat;
  const title = workbench ? "对话工作台" : "协作空间";
  const goBack = () => {
    onOpenChange(false);
    router.push(returnTo);
  };

  const actions = <>
    <ShellIconButton icon="arrow-left-right" label={wide ? "\u5207\u6362\u7a84\u5e45" : "\u5207\u6362\u5bbd\u5e45"}
      onClick={() => setWide(!wide)} />
    {pathname !== productRoutes.assistant && <ShellIconButton icon="workspace" label="打开协作空间"
      onClick={() => router.push(pathname === productRoutes.chatVerification
        ? `${productRoutes.assistant}?from=verification`
        : workbench ? `${productRoutes.assistant}?from=chat` : productRoutes.assistant)} />}
    {!standalone && <ShellIconButton icon="x" label="关闭对话面板" onClick={() => onOpenChange(false)} />}
  </>;

  return (
    <ProductApplicationShell snapshot={snapshot} accountUser={session?.user} sampleAccount={snapshot === localShellSnapshot}
      developerPreview={developerPreview}
      assistant={{ open, onOpenChange: next => {
        if (standalone) goBack();
        else onOpenChange(next);
      } }}>
      {overlay}
      <AuxiliaryHost open={open} presentation={standalone ? "page" : "dock"} width={wide ? "wide" : "narrow"}
        title="小影" description="当前工作空间的助手对话" closeLabel="收起小影" showHeading={false}
        onOpenChange={onOpenChange}
        content={durable.loaded && context ? (
          <DurableAssistantPanel session={durable.loaded.session} transport={durable.loaded.transport}
            context={context} contextLabel={contextLabel} actions={actions} onRetry={durable.retry} />
        ) : (
          <Stack gap="md" className="p-lg">
            <ShellPanelToolbar title="小影" actions={actions} />
            {durable.failed ? <>
              <Banner tone="warning" title="协作服务暂时不可用" />
              <Button variant="outline" onClick={durable.retry}>重新检查</Button>
            </> : <Banner title={blocked ? "当前工作空间无法使用助手" : "正在读取协作记录"} />}
          </Stack>
        )}
        pageWorkspace={standalone ? {
          title, panelLabel: "小影对话", switchLabel: "协作视图",
          header: <ShellPanelToolbar variant="workspace" title={title}
            actions={workbench
              ? <ButtonLink href={productRoutes.chatVerification} variant="ghost" size="sm">调用验收</ButtonLink>
              : <Button variant="ghost" size="sm" onClick={goBack}>返回业务</Button>} />,
          content: durable.loaded ? <DurableAssistantCanvas session={durable.loaded.session} contextLabel={contextLabel} /> : <EmptyState variant="inline" icon="clipboard" title="等待协作任务"
            description="从对话开始，在这里查看进展与成果。" />,
        } : undefined}>
        {children}
      </AuxiliaryHost>
    </ProductApplicationShell>
  );
}
