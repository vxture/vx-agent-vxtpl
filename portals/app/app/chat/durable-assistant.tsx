"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AiPanel, AiWorkspace, EN_AI_LABELS, type AiPanelLabels, type AiWorkspaceLabels } from "@vxturestudio/ai-framework/react";
import "@vxturestudio/ai-framework/styles/panel.css";
import { terminal, type AiExecutionOptions } from "@vxturestudio/ai-framework/contracts";
import type { AiSession } from "@vxturestudio/ai-framework/controller";
import { Banner, Button, Stack, StatusBadge } from "@vxture/design-system";
import { DISABLED_ASSISTANT_CONFIRMATION_MODES } from "./assistant-confirmation-policy";
import { ASSISTANT_ATTACHMENT_BYTES, ASSISTANT_ATTACHMENT_COUNT } from "./assistant-attachment-policy";
import { createDurableAssistantTransport, type DurableAssistantTransport } from "./durable-assistant-client";
import { ChatRequestError, type ChatContext } from "./client";
import { watchAssistantProgress } from "./assistant-progress";
import { DOCUMENT_CONVERSION_SKILL, MAX_MESSAGE_LENGTH, WEB_SEARCH_SKILL } from "./types";

const labels: AiPanelLabels = {
  ...EN_AI_LABELS, title: "小影对话", history: "对话历史", historySearch: "搜索对话", historyEmpty: "暂无对话",
  historyUnavailable: "暂时无法读取对话历史", loading: "正在读取", newConversation: "新对话",
  context: "对话范围", noContext: "当前工作空间", greeting: "想先处理哪件事？", greetingHint: "说明你的目标，小影会和你一起梳理。",
  input: "给小影发消息", send: "发送", acceptSuggestion: "填入推荐", submitUnknown: "发送结果待确认，请查询原请求。",
  submitFailed: "消息未提交，草稿已保留。", denied: "当前工作空间无法使用助手",
  revalidating: "正在核验工作空间", recover: "查询原请求", disconnected: "连接已中断，可查询原任务。",
  slowProgress: "超过 30 秒未收到新进展，执行结果待确认。",
  recoveryRequired: "结果待确认，查询原任务以恢复进展。", modelCompleted: "已收到模型回复，正在完成任务。",
  approve: "确认执行", reject: "拒绝执行", expired: "确认已过期，可取消后重新发起。",
  confirmation: "确认操作", confirming: "正在提交确认", cancel: "取消任务", cancelling: "正在取消",
  artifact: "成果", newMessages: "查看最新消息", sample: "本地样例", moreHistory: "加载更多",
  unsent: "请先处理当前任务。", moreActions: "更多操作",
  roles: { user: "你", assistant: "小影", tool: "执行结果", system: "提示" },
  statuses: {
    queued: "待执行", running: "正在回复", "awaiting-confirmation": "待确认", cancelling: "取消中",
    succeeded: "已完成", partial: "部分完成", failed: "未完成", cancelled: "已取消", "outcome-unknown": "结果待确认",
  },
};

const workspaceLabels: AiWorkspaceLabels = {
  emptyTitle: "等待协作任务", emptyDescription: "从对话开始，在这里查看进展与成果。",
  progress: "执行进展", task: "任务目标", focus: "对话范围", noTask: "尚未创建任务",
  artifacts: "成果与回执", noArtifacts: "本轮成果将在执行后显示。",
};

const skillLabels: Record<string, string> = {
  [DOCUMENT_CONVERSION_SKILL]: "文档转换",
  [WEB_SEARCH_SKILL]: "网页搜索",
  summarize: "摘要",
  "code-exec": "代码执行",
  "data-analysis": "数据分析",
};

export function useDurableAssistant(
  context: ChatContext | null | undefined, blocked: boolean, enabled: boolean,
  onAccessFailure?: (error: unknown, scopeKey: string) => boolean,
) {
  const [loaded, setLoaded] = useState<{ scopeKey: string; session: AiSession; transport: DurableAssistantTransport }>();
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const onFailure = useRef(onAccessFailure);
  onFailure.current = onAccessFailure;
  const scopeKey = context?.scopeKey;
  const active = Boolean(scopeKey && !blocked && enabled);
  useEffect(() => {
    if (!active || !scopeKey) return;
    setFailed(false);
    const abort = new AbortController();
    const transport = createDurableAssistantTransport(scopeKey, (error, key) => onFailure.current?.(error, key) ?? false);
    let session: AiSession | undefined;
    void transport.open(abort.signal).then(next => {
      if (abort.signal.aborted) { next.dispose(); return; }
      session = next;
      setLoaded({ scopeKey, session: next, transport });
      void next.initialize();
    }).catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => {
      abort.abort();
      session?.dispose();
      setLoaded(current => current?.session === session ? undefined : current);
    };
  }, [active, scopeKey, revision]);
  return {
    loaded: active && loaded?.scopeKey === scopeKey ? loaded : undefined,
    failed, retry: () => setRevision(value => value + 1),
  };
}

export function DurableAssistantPanel({ session, transport, context, contextLabel, title, actions, open, onClose, onRetry }: {
  session: AiSession; transport: DurableAssistantTransport; context: ChatContext; contextLabel: string;
  title: string; actions: ReactNode; open: boolean; onClose?: () => void; onRetry: () => void;
}) {
  const data = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  const view = useSyncExternalStore(session.controller.subscribe, session.controller.getSnapshot, session.controller.getSnapshot);
  const controller = useMemo(() => ({
    ...session.controller,
    edit: (text: string) => session.controller.edit(text.slice(0, MAX_MESSAGE_LENGTH)),
  }), [session]);
  const [options, setOptions] = useState<AiExecutionOptions>({ confirmationMode: "ask_always", skillIds: [] });
  const [now, setNow] = useState(Date.now);
  const [resuming, setResuming] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string>();
  const run = view.run?.snapshot;
  const confirmationExpiry = run?.confirmation?.state === "pending" ? run.confirmation.expiresAt : null;
  useEffect(() => {
    if (confirmationExpiry === null) return;
    setNow(Date.now());
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, confirmationExpiry - Date.now()) + 20);
    return () => clearTimeout(timer);
  }, [confirmationExpiry]);
  useEffect(() => {
    if (!open || data.busy || !run || terminal(run.status) || !["queued", "running", "cancelling"].includes(run.status)) return;
    return watchAssistantProgress(document, () => void session.recover());
  }, [open, data.busy, run?.runId, run?.status, session]);

  const executeManually = async () => {
    if (!run || resuming) return;
    setResuming(true);
    try {
      await transport.execute(run.runId, AbortSignal.timeout(220000));
    } catch {
      session.disconnect();
    } finally {
      await session.recover();
      setResuming(false);
    }
  };
  if (data.status === "loading") return <div className="p-lg"><Banner title="正在读取协作记录" /></div>;
  if (data.status === "unavailable") return <Stack gap="md" className="p-lg">
    <Banner tone="warning" title="暂时无法恢复本次协作" />
    <Button variant="outline" onClick={onRetry}>重新检查</Button>
  </Stack>;

  const offered = context.skills.filter(skill => skill.allowed);
  const skillIds = options.skillIds.filter(id => offered.some(skill => skill.code === id));
  const attachmentSelected = Boolean(view.draft.attachments?.length);
  const canResume = run?.status === "queued" || run?.status === "cancelling" ||
    run?.status === "running" && Boolean(run.confirmation && run.confirmation.state !== "pending");
  const cancel = run?.status === "queued" || run?.status === "awaiting-confirmation" ? session.cancel : undefined;
  return <AiPanel controller={controller} labels={{ ...labels, title: title + "对话" }} agentName={labels.roles.assistant} toolbarTitle={title} contextLabel={contextLabel}
    headerActions={actions} sample={context.atlasSource === "mock"} now={now} busy={data.busy || resuming}
    preserveDrafts autoFocusComposer={open} onEscape={open ? onClose : undefined} createIntent={() => crypto.randomUUID()}
    suggestedPrompt={view.conversationId === null && !skillIds.length ? "帮我整理一份今天的工作计划模板" : undefined}
    renderMessage={message => {
      if (message.role !== "system") return message.text;
      if (message.state === "failed") return message.text.split("\n", 1)[0];
      return null;
    }}
    headerStatus={data.error === "storage" ? <StatusBadge tone="danger">草稿无法保存</StatusBadge> : undefined}
    execution={{
      value: { confirmationMode: options.confirmationMode, skillIds },
      modeLocale: "zh-CN",
      disabledModes: DISABLED_ASSISTANT_CONFIRMATION_MODES,
      skills: offered.map(skill => ({ id: skill.code, label: skillLabels[skill.code] ?? skill.label, description: "", disabled: attachmentSelected })),
      labels: { skills: "技能", search: "搜索技能", empty: "暂无可用技能", clear: "清除选择" },
      onChange: next => setOptions({ ...next, skillIds: next.skillIds.slice(-1) }),
    }}
    attachments={skillIds.length ? undefined : {
      accept: ".txt,.md", maxFiles: ASSISTANT_ATTACHMENT_COUNT, maxBytes: ASSISTANT_ATTACHMENT_BYTES,
      labels: { upload: "上传附件", uploading: "正在上传", remove: "从草稿移除", failed: attachmentError ?? "附件上传失败",
        limit: "最多上传 2 个文件，每个不超过 4 KB。", hint: "UTF-8 文本或 Markdown，上传后 7 天内可用" },
      async upload(files, signal) {
        setAttachmentError(undefined);
        try {
          return await transport.upload(files, signal);
        } catch (error) {
          if (error instanceof ChatRequestError && error.code === "attachment-capacity") setAttachmentError(error.message);
          throw error;
        }
      },
    }}
    modelSettingsPlaceholder={{ label: "\u6a21\u578b\u4e0e\u8def\u7531\u8bbe\u7f6e", hint: "\u6a21\u578b\u4e0e\u8def\u7531\u8bbe\u7f6e\uff0c\u89c4\u5212\u4e2d" }}
    voicePlaceholder={{ label: "语音输入，规划中", hint: "语音输入，规划中" }}
    composerTools={canResume ? <Button size="sm" variant="outline" onClick={() => void executeManually()} disabled={data.busy || resuming}>
      执行待处理任务
    </Button> : undefined}
    onSubmit={session.submit} onConfirm={session.confirm} onCancel={cancel} onRecover={() => void session.recover()}
    onHistory={() => void session.history()} onSelectConversation={id => void session.select(id)}
    onNewConversation={() => void session.select(null)} />;
}

export function DurableAssistantCanvas({ session, contextLabel }: { session: AiSession; contextLabel: string }) {
  const view = useSyncExternalStore(session.controller.subscribe, session.controller.getSnapshot, session.controller.getSnapshot);
  const run = view.run?.snapshot;
  const messages = run?.messages ?? [];
  const current = messages.slice(messages.findLastIndex(message => message.role === "user"));
  const answer = current.findLast(message => message.role === "assistant");
  return <AiWorkspace controller={session.controller} labels={workspaceLabels} panelLabels={labels}
    contextLabel={contextLabel}
    artifactContent={answer && <p className="whitespace-pre-wrap break-words text-body">{answer.text}</p>} />;
}
