"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AuxiliaryHost } from "@vxturestudio/app-framework/auxiliary/react";
import "@vxturestudio/app-framework/styles/auxiliary.css";
import { Banner, Button, EmptyState, SectionHeader, ShellAgentButton, ShellIconButton, ShellPanelToolbar, Stack, StatusBadge } from "../ds";
import { ProductHeader } from "../framework/product-chrome";
import { productRoutes } from "../framework/product-experience";
import { useAssistantConversations } from "./assistant-conversations";
import { AssistantPanel } from "./assistant-panel";
import { DurableAssistantCanvas, DurableAssistantPanel, useDurableAssistant } from "./durable-assistant";
import { ChatWorkspaceAccess, type WorkspaceAccess } from "./workspace-access";

type AssistantAccess = Pick<WorkspaceAccess, "context" | "blocked" | "onAccessFailure">;

export function AssistantFrame({ children, access, renderHeader, className }: {
  children: ReactNode | ((open: boolean) => ReactNode);
  access?: AssistantAccess;
  renderHeader?: (control: ReactNode, open: boolean) => ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const pathname = usePathname();
  const standalone = pathname === productRoutes.assistant;
  const lastBusiness = useRef<string>(productRoutes.home);
  const [returnTo, setReturnTo] = useState<string>(productRoutes.home);

  useEffect(() => {
    if (standalone) {
      setStarted(true);
      setReturnTo(new URLSearchParams(location.search).get("from") === "chat" ? productRoutes.chat : lastBusiness.current);
    } else {
      lastBusiness.current = pathname;
    }
  }, [pathname, standalone]);

  const show = standalone || open;
  const render = (workspace?: AssistantAccess) => (
    <AssistantSurface access={workspace} standalone={standalone}
      returnTo={returnTo} open={show} renderHeader={renderHeader} className={className}
      onOpenChange={next => { setOpen(next); if (next) setStarted(true); }}>
      {typeof children === "function" ? children(show) : children}
    </AssistantSurface>
  );
  // Keep the frame mounted on first open, including its primary content.
  if (access) return render(access);
  return <ChatWorkspaceAccess enabled={started || show} showRecovery={show}
    onRecoveryDismiss={standalone ? undefined : () => setOpen(false)}>{render}</ChatWorkspaceAccess>;
}

function AssistantSurface({ access, children, standalone, returnTo, open, onOpenChange, renderHeader, className }: {
  access?: AssistantAccess;
  children: ReactNode;
  standalone: boolean;
  returnTo: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  renderHeader?: (control: ReactNode, open: boolean) => ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [wide, setWide] = useState(false);
  const trigger = useRef<HTMLSpanElement>(null);
  const chat = useAssistantConversations(access?.context?.scopeKey, access?.onAccessFailure ?? (() => false));
  const blocked = access?.blocked ?? true;
  const durable = useDurableAssistant(access?.context, blocked, open, access?.onAccessFailure);
  const latest = blocked ? undefined : chat.active?.turns.at(-1);
  const control = <span ref={trigger}>
    <ShellAgentButton active={open} label={open ? "\u6536\u8d77\u5c0f\u5f71" : "\u6253\u5f00\u5c0f\u5f71"} onClick={() => {
      if (standalone) router.push(returnTo);
      else onOpenChange(!open);
    }} />
  </span>;

  const actions = <>
    <ShellIconButton icon="arrow-left-right" label={wide ? "\u5207\u6362\u7a84\u5e45" : "\u5207\u6362\u5bbd\u5e45"}
      onClick={() => setWide(!wide)} />
    {!standalone && <ShellIconButton icon="workspace" label="打开协作空间"
      disabled={pathname === productRoutes.chat && latest?.state === "pending"}
      onClick={() => router.push(pathname === productRoutes.chat ? `${productRoutes.assistant}?from=chat` : productRoutes.assistant)} />}
    {!standalone && <ShellIconButton icon="x" label="关闭对话面板" onClick={() => onOpenChange(false)} />}
  </>;

  return (
    <div className={`product-framework assistant-frame ${className ?? ""}`} data-assistant-workspace={standalone || undefined}>
      {renderHeader ? renderHeader(control, open) : <ProductHeader assistant={control} />}
      <AuxiliaryHost open={open} presentation={standalone ? "page" : "dock"} width={wide ? "wide" : "narrow"}
        title="小影" description="当前工作空间的助手对话" closeLabel="收起小影" showHeading={false}
        onOpenChange={onOpenChange} returnFocus={() => trigger.current?.querySelector("button") ?? null}
        content={access?.context?.durableAssistant ? (
          durable.loaded ? <DurableAssistantPanel session={durable.loaded.session} transport={durable.loaded.transport}
            context={access.context} actions={actions} /> :
            <Stack gap="md" className="p-lg">
              <ShellPanelToolbar title="小影" actions={actions} />
              {durable.failed ? <>
                <Banner tone="warning" title="协作服务暂时不可用" />
                <Button variant="outline" onClick={durable.retry}>重新检查</Button>
              </> : <Banner title={blocked ? "当前工作空间无法使用助手" : "正在读取协作记录"} />}
            </Stack>
        ) : <AssistantPanel key={access?.context?.scopeKey} chat={chat} context={access?.context ?? null} blocked={blocked}
          actions={actions} onClose={standalone ? undefined : () => onOpenChange(false)} />}
        pageWorkspace={standalone ? {
          title: "协作空间", panelLabel: "小影对话", switchLabel: "协作视图",
          header: <ShellPanelToolbar variant="workspace" title="协作空间"
            actions={<Button variant="ghost" size="sm" onClick={() => router.push(returnTo)}>返回业务</Button>} />,
          content: durable.loaded ? <DurableAssistantCanvas session={durable.loaded.session} /> : latest ? <Stack gap="lg">
            <SectionHeader title="当前协作" icon="list-checks" divider={false}
              action={<StatusBadge tone={latest.state === "received" ? "success" : latest.state === "failed" ? "danger" : "neutral"}>
                {{ pending: "等待回执", received: "已完成", failed: "未完成", unknown: "结果待确认" }[latest.state]}
              </StatusBadge>} />
            <p className="whitespace-pre-wrap break-words text-body">{latest.prompt}</p>
            {latest.state === "received" && <>
              <SectionHeader title="协作成果" icon="clipboard" divider={false} />
              <p className="whitespace-pre-wrap break-words text-body">{latest.reply.message.content}</p>
              {latest.reply.requestId && <p className="break-all text-body-small text-muted-foreground">Atlas 回执 {latest.reply.requestId}</p>}
              {latest.reply.skill?.callId && <p className="break-all text-body-small text-muted-foreground">Runos 回执 {latest.reply.skill.callId}</p>}
            </>}
            {latest.state === "failed" && <p className="text-body text-destructive">{latest.message}</p>}
          </Stack> : <EmptyState variant="inline" icon="clipboard" title="等待协作任务"
            description="从对话开始，在这里查看进展与成果。" />,
        } : undefined}>
        {children}
      </AuxiliaryHost>
    </div>
  );
}
